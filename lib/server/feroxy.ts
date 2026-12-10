import { DAY_MS } from '@/lib/economy'
import { isProfileEffectId, visibleEffect } from '@/lib/effects'
import {
  DEFAULT_PROFILE_STYLE,
  FEROXY_PLANS,
  JETON_FEROXY_PLANS,
  isHexColor,
  isProfileFontId,
  type FeroxyPlanId,
  type ProfileStyle,
} from '@/lib/feroxy'
import {
  AccountError,
  accountFeroxy,
  buildWallet,
  findActiveHandle,
  requireAccountByToken,
} from '@/lib/server/accounts'
import { mutateState, type Account } from '@/lib/server/profile-store'
import { recordTransaction } from '@/lib/server/wallet'
import type { WalletSnapshot } from '@/lib/types'

// Süre uzatır. Üyelik hâlâ aktifse gün eklenir ve başlangıç tarihi korunur (rozet evrimi kesilmez);
// süresi bitmişse yeni üyelik 1. aydan (Bronz) başlar.
export function grantFeroxyDays(account: Account, days: number, plan: Account['feroxyPlan'], now = new Date()): void {
  const nowMs = now.getTime()
  const currentUntil = account.feroxyUntil ? Date.parse(account.feroxyUntil) : 0
  const isActive = Number.isFinite(currentUntil) && currentUntil > nowMs

  if (isActive) {
    account.feroxyUntil = new Date(currentUntil + days * DAY_MS).toISOString()
    account.feroxyStartDate ??= now.toISOString()
  } else {
    account.feroxyStartDate = now.toISOString()
    account.feroxyUntil = new Date(nowMs + days * DAY_MS).toISOString()
  }
  account.feroxyPlan = plan
}

// Ödeme sonrası: Feroxy günleri + anında Jeton bonusu.
export function activatePaidPlan(account: Account, plan: FeroxyPlanId, source: string): void {
  const config = FEROXY_PLANS[plan]
  grantFeroxyDays(account, config.days, plan)
  recordTransaction(account, config.bonus, `${config.label} bonusu (${source})`)
}

export async function buyFeroxyWithJeton(token: string, planId: string): Promise<WalletSnapshot> {
  const plan = JETON_FEROXY_PLANS.find((item) => item.id === planId)
  if (!plan) throw new AccountError(400, 'Invalid Feroxy package.')

  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    if (account.coins < plan.cost) throw new AccountError(402, 'Not enough Coins.')

    recordTransaction(account, -plan.cost, `${plan.label} purchased`)
    grantFeroxyDays(account, plan.days, 'jeton')
    return buildWallet(state, account)
  })
}

function readBool(source: Record<string, unknown>, key: string, fallback: boolean): boolean {
  return typeof source[key] === 'boolean' ? (source[key] as boolean) : fallback
}

export async function updateProfileStyle(token: string, body: unknown): Promise<ProfileStyle> {
  const source = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {}

  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    if (!accountFeroxy(account).active) {
      throw new AccountError(403, 'An active Feroxy membership is required for these features.')
    }

    const fontValue = source.font
    if (fontValue !== null && fontValue !== undefined && fontValue !== '' && !isProfileFontId(fontValue)) {
      throw new AccountError(422, 'Invalid font.')
    }
    for (const key of ['glowColor', 'frameColor', 'cursorColor']) {
      if (source[key] !== undefined && !isHexColor(source[key])) {
        throw new AccountError(422, 'Colors must use #RRGGBB format.')
      }
    }

    const handle = findActiveHandle(state, account)
    const previous = handle.profile.style ?? DEFAULT_PROFILE_STYLE
    const style: ProfileStyle = {
      font: fontValue ? (fontValue as string) : null,
      glow: readBool(source, 'glow', previous.glow),
      glowColor: isHexColor(source.glowColor) ? source.glowColor : previous.glowColor,
      frame: readBool(source, 'frame', previous.frame),
      frameColor: isHexColor(source.frameColor) ? source.frameColor : previous.frameColor,
      cursorTrail: readBool(source, 'cursorTrail', previous.cursorTrail),
      cursorColor: isHexColor(source.cursorColor) ? source.cursorColor : previous.cursorColor,
    }
    handle.profile = { ...handle.profile, style }
    return style
  })
}

// Empty value clears the effect. Premium effects are rejected for accounts without an active Feroxy membership.
export async function setProfileEffect(token: string, value: string): Promise<WalletSnapshot> {
  if (value !== '' && !isProfileEffectId(value)) throw new AccountError(422, 'Invalid effect.')

  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    const effect = isProfileEffectId(value) ? value : null
    if (effect && visibleEffect(effect, accountFeroxy(account).active) === null) {
      throw new AccountError(403, 'This effect requires an active Feroxy membership.')
    }

    const handle = findActiveHandle(state, account)
    handle.profile = { ...handle.profile, effect }
    return buildWallet(state, account)
  })
}
