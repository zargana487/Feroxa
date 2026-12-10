import { randomInt } from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'
import { DAY_MS } from '@/lib/economy'
import { AccountError, readField, requireAccountByToken } from '@/lib/server/accounts'
import { grantFeroxyDays } from '@/lib/server/feroxy'
import { errorResponse } from '@/lib/server/http'
import { mutateState, readState } from '@/lib/server/profile-store'
import { recordTransaction } from '@/lib/server/wallet'

export const dynamic = 'force-dynamic'

const SESSION_COOKIE = 'feroxabot_session'

// Nine-slice wheel: 3 empty, 2x 1-day Feroxy, 2x 3-day Feroxy, 2x 100K Coins
export const WHEEL_SLICES = [
  { index: 0, label: '0 (Empty)', type: 'empty', value: 0 },
  { index: 1, label: '1 Day Feroxy', type: 'feroxy', value: 1 },
  { index: 2, label: '100K Coins', type: 'coins', value: 100_000 },
  { index: 3, label: '0 (Empty)', type: 'empty', value: 0 },
  { index: 4, label: '3 Days Feroxy', type: 'feroxy', value: 3 },
  { index: 5, label: '0 (Empty)', type: 'empty', value: 0 },
  { index: 6, label: '1 Day Feroxy', type: 'feroxy', value: 1 },
  { index: 7, label: '100K Coins', type: 'coins', value: 100_000 },
  { index: 8, label: '3 Days Feroxy', type: 'feroxy', value: 3 },
] as const

async function getSessionToken(): Promise<string> {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (!token) throw new AccountError(401, 'You must sign in.')
  return token
}

export async function GET() {
  try {
    const token = await getSessionToken()
    const state = await readState()
    const account = requireAccountByToken(state, token)
    const lastSpun = account.wheelSpunAt ? Date.parse(account.wheelSpunAt) : 0
    const nextAt = lastSpun && lastSpun + DAY_MS > Date.now() ? new Date(lastSpun + DAY_MS).toISOString() : null
    return NextResponse.json({ nextAt })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = await getSessionToken()
    const body = await request.json().catch(() => null)
    const action = readField(body, 'action')

    if (action === 'redeem') {
      const code = readField(body, 'code').trim().toUpperCase()
      if (!code) throw new AccountError(422, 'Please enter a code.')

      const message = await mutateState((state) => {
        const account = requireAccountByToken(state, token)
        const promo = state.promoCodes?.[code]
        if (!promo) throw new AccountError(404, 'Invalid or expired promo code.')
        if (promo.usedBy.includes(account.id)) throw new AccountError(409, 'You have already used this code.')
        if (promo.usedBy.length >= promo.maxUses) throw new AccountError(410, 'This code has reached its usage limit.')

        promo.usedBy.push(account.id)
        account.redeemedPromos ??= []
        account.redeemedPromos.push(code)
        grantFeroxyDays(account, promo.days, 'dev')
        return `Congratulations! ${promo.days} days of Feroxy were added to your account.`
      })

      return NextResponse.json({ ok: true, message })
    }

    if (action === 'spin') {
      const result = await mutateState((state) => {
        const account = requireAccountByToken(state, token)
        const now = Date.now()
        const lastSpun = account.wheelSpunAt ? Date.parse(account.wheelSpunAt) : 0
        if (lastSpun && lastSpun + DAY_MS > now) {
          throw new AccountError(429, 'You have already used today\'s spin. Come back in 24 hours!')
        }

        const picked = WHEEL_SLICES[randomInt(0, WHEEL_SLICES.length)]
        account.wheelSpunAt = new Date(now).toISOString()

        let message = 'No luck this time! Try again tomorrow.'
        if (picked.type === 'feroxy') {
          grantFeroxyDays(account, picked.value, 'dev')
          message = `Congratulations! You won ${picked.value} day(s) of Feroxy!`
        } else if (picked.type === 'coins') {
          recordTransaction(account, picked.value, 'Daily Spin Reward')
          message = `Congratulations! You won ${picked.value.toLocaleString('en-US')} Coins!`
        }

        return {
          sliceIndex: picked.index,
          label: picked.label,
          won: picked.type !== 'empty',
          message,
          nextAt: new Date(now + DAY_MS).toISOString(),
        }
      })

      return NextResponse.json({ ok: true, ...result })
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 })
  } catch (error) {
    return errorResponse(error)
  }
}
