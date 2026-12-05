import { createHash, timingSafeEqual } from 'node:crypto'
import type { NextRequest } from 'next/server'
import { isBadgeId } from '@/lib/badges'
import { FEROXY_PLANS, isFeroxyPlanId, isFeroxyTier, type FeroxyTier } from '@/lib/feroxy'
import {
  AccountError,
  accountBadges,
  accountFeroxy,
  ownedHandles,
} from '@/lib/server/accounts'
import { activatePaidPlan, grantFeroxyDays } from '@/lib/server/feroxy'
import {
  lookupAccount,
  mutateState,
  readState,
  type Account,
  type PaymentRequest,
  type PromoCode,
  type StoreState,
} from '@/lib/server/profile-store'
import { recordTransaction } from '@/lib/server/wallet'
import type { BadgeId } from '@/lib/types'

const DEFAULT_DEV_PASSWORD = 'feroxa2627badgevermedev'
const MAX_FAILURES = 8
const FAILURE_WINDOW_MS = 10 * 60 * 1000
const MAX_COIN_CHANGE = 1_000_000_000_000

const failures = new Map<string, { count: number; firstAt: number }>()

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest()
}

function clientKey(request: NextRequest): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
}

export function assertDevAccess(request: NextRequest): void {
  const key = clientKey(request)
  const now = Date.now()
  const record = failures.get(key)
  if (record && now - record.firstAt > FAILURE_WINDOW_MS) failures.delete(key)

  const current = failures.get(key)
  if (current && current.count >= MAX_FAILURES) {
    throw new AccountError(429, 'Çok fazla hatalı deneme. Daha sonra tekrar dene.')
  }

  const expected = process.env.DEV_PANEL_PASSWORD || DEFAULT_DEV_PASSWORD
  const given = request.headers.get('x-dev-password') ?? ''
  if (!timingSafeEqual(digest(given), digest(expected))) {
    failures.set(key, { count: (current?.count ?? 0) + 1, firstAt: current?.firstAt ?? now })
    throw new AccountError(401, 'Şifre hatalı.')
  }
  failures.delete(key)
}

export type DevUser = {
  accountId: string
  email: string
  activeUsername: string
  handles: string[]
  coins: number
  joinOrder: number
  badges: BadgeId[]
  grantedBadges: BadgeId[]
  revokedBadges: BadgeId[]
  manualTier: FeroxyTier | null
  feroxy: ReturnType<typeof accountFeroxy>
}

function toDevUser(state: StoreState, account: Account): DevUser {
  return {
    accountId: account.id,
    email: account.email,
    activeUsername: account.activeUsername,
    handles: ownedHandles(state, account).map((handle) => handle.username),
    coins: account.coins,
    joinOrder: account.joinOrder ?? 0,
    badges: accountBadges(state, account),
    grantedBadges: account.grantedBadges ?? [],
    revokedBadges: account.revokedBadges ?? [],
    manualTier: account.manualTier ?? null,
    feroxy: accountFeroxy(account),
  }
}

export async function searchUsers(query: string): Promise<DevUser[]> {
  const raw = query.trim()
  const text = raw.toLowerCase().replace(/^@/, '')
  if (!text) return []
  const state = await readState()
  const found = new Map<string, Account>()

  const numericId = Number(raw.replace(/^#/, ''))
  if (Number.isInteger(numericId) && numericId > 0) {
    for (const acc of Object.values(state.accounts)) {
      if (acc.joinOrder === numericId) found.set(acc.id, acc)
    }
  }

  const byId = lookupAccount(state, raw)
  if (byId) found.set(byId.id, byId)

  for (const handle of Object.values(state.handles)) {
    const owner = lookupAccount(state, handle.ownerId)
    if (!owner) continue
    if (handle.profile.id === query.trim() || handle.username === text || handle.username.includes(text)) {
      found.set(owner.id, owner)
    }
  }
  return [...found.values()].slice(0, 10).map((account) => toDevUser(state, account))
}

function requireAccount(state: StoreState, accountId: string): Account {
  const account = lookupAccount(state, accountId)
  if (!account) throw new AccountError(404, 'Kullanıcı bulunamadı.')
  return account
}

export async function devGrantFeroxy(accountId: string, plan: string, withBonus: boolean): Promise<DevUser> {
  if (!isFeroxyPlanId(plan)) throw new AccountError(400, 'Geçersiz plan.')
  return mutateState((state) => {
    const account = requireAccount(state, accountId)
    if (withBonus) {
      activatePaidPlan(account, plan, 'Geliştirici hediyesi')
    } else {
      grantFeroxyDays(account, FEROXY_PLANS[plan].days, 'dev')
    }
    return toDevUser(state, account)
  })
}

export async function devRevokeFeroxy(accountId: string): Promise<DevUser> {
  return mutateState((state) => {
    const account = requireAccount(state, accountId)
    account.feroxyUntil = null
    account.feroxyStartDate = null
    account.feroxyPlan = null
    account.manualTier = null
    return toDevUser(state, account)
  })
}

export async function devSetTier(accountId: string, tier: unknown): Promise<DevUser> {
  if (tier !== null && !isFeroxyTier(tier)) throw new AccountError(400, 'Geçersiz kademe.')
  return mutateState((state) => {
    const account = requireAccount(state, accountId)
    account.manualTier = tier
    return toDevUser(state, account)
  })
}

export async function devSetBadge(accountId: string, badge: string, mode: string): Promise<DevUser> {
  if (!isBadgeId(badge)) throw new AccountError(400, 'Geçersiz rozet.')
  if (mode !== 'grant' && mode !== 'revoke' && mode !== 'reset') throw new AccountError(400, 'Geçersiz işlem.')

  return mutateState((state) => {
    const account = requireAccount(state, accountId)
    const granted = (account.grantedBadges ?? []).filter((item) => item !== badge)
    const revoked = (account.revokedBadges ?? []).filter((item) => item !== badge)
    if (mode === 'grant') granted.push(badge)
    if (mode === 'revoke') revoked.push(badge)
    account.grantedBadges = granted
    account.revokedBadges = revoked
    return toDevUser(state, account)
  })
}

export async function devChangeCoins(accountId: string, amount: number, label: string): Promise<DevUser> {
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > MAX_COIN_CHANGE) {
    throw new AccountError(422, 'Geçerli bir tam sayı gir (0 olamaz).')
  }
  return mutateState((state) => {
    const account = requireAccount(state, accountId)
    const applied = Math.max(amount, -account.coins)
    recordTransaction(account, applied, label || (amount > 0 ? 'Geliştirici eklemesi' : 'Geliştirici düzeltmesi'))
    return toDevUser(state, account)
  })
}

export async function listPaymentRequests(): Promise<PaymentRequest[]> {
  const state = await readState()
  return [...(state.paymentRequests ?? [])].reverse().slice(0, 50)
}

export async function resolvePaymentRequest(id: string, approve: boolean): Promise<PaymentRequest[]> {
  await mutateState((state) => {
    const request = (state.paymentRequests ?? []).find((item) => item.id === id)
    if (!request || request.status !== 'pending') throw new AccountError(404, 'Bekleyen istek bulunamadı.')
    request.status = approve ? 'approved' : 'rejected'
    if (approve) {
      const account = requireAccount(state, request.accountId)
      activatePaidPlan(account, request.plan, request.method === 'paypal' ? 'PayPal' : 'Papara')
    }
  })
  return listPaymentRequests()
}

export async function listPromoCodes(): Promise<PromoCode[]> {
  const state = await readState()
  return Object.values(state.promoCodes ?? {}).reverse()
}

export async function createPromoCode(rawCode: string, days: number, maxUses: number): Promise<PromoCode[]> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
  if (!code || code.length < 2) throw new AccountError(422, 'Kod en az 2 karakter olmalı.')
  if (!Number.isInteger(days) || days < 1 || days > 3650) throw new AccountError(422, 'Gün sayısı 1–3650 arası olmalı.')
  if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 10000) throw new AccountError(422, 'Kullanım limiti 1–10000 arası olmalı.')

  await mutateState((state) => {
    state.promoCodes ??= {}
    if (state.promoCodes[code]) throw new AccountError(409, 'Bu kod zaten mevcut.')
    state.promoCodes[code] = {
      code,
      days,
      maxUses,
      usedBy: [],
      createdAt: new Date().toISOString(),
    }
  })
  return listPromoCodes()
}

export async function deletePromoCode(rawCode: string): Promise<PromoCode[]> {
  const code = rawCode.trim().toUpperCase()
  await mutateState((state) => {
    if (state.promoCodes) delete state.promoCodes[code]
  })
  return listPromoCodes()
}
