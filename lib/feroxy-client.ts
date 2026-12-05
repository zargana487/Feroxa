import { getSessionToken } from '@/lib/local-store'
import type { FeroxyPlanId, ProfileStyle } from '@/lib/feroxy'

const SESSION_MISSING = 'Oturum bulunamadı. Tekrar giriş yap.'
const NETWORK_ERROR = 'Sunucuya ulaşılamadı. Tekrar dene.'
const UNKNOWN_ERROR = 'Bir şeyler ters gitti. Tekrar dene.'

export type ClientResult<T> = { ok: true; data: T } | { ok: false; message: string }

async function authedRequest<T>(url: string, method: 'POST' | 'PUT', body: unknown): Promise<ClientResult<T>> {
  const token = getSessionToken()
  if (!token) return { ok: false, message: SESSION_MISSING }
  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    })
    const data = (await response.json().catch(() => ({}))) as T & { error?: string }
    if (!response.ok) return { ok: false, message: data.error ?? UNKNOWN_ERROR }
    return { ok: true, data }
  } catch {
    return { ok: false, message: NETWORK_ERROR }
  }
}

export type CryptoInvoice = {
  paymentId: string
  address: string
  amount: number
  currency: string
  plan: FeroxyPlanId
  priceEur: number
}

export function createCryptoInvoice(plan: FeroxyPlanId, coin: 'ltc' | 'btc') {
  return authedRequest<{ invoice: CryptoInvoice }>('/api/nowpayments', 'POST', { plan, coin })
}

export function submitManualPayment(method: 'paypal' | 'papara', plan: FeroxyPlanId, reference: string) {
  return authedRequest<{ ok: true }>('/api/checkout/manual', 'POST', { method, plan, reference })
}

export function saveProfileStyle(style: Partial<ProfileStyle>) {
  return authedRequest<{ style: ProfileStyle }>('/api/feroxy/style', 'PUT', style)
}

export type GameResult = {
  game: 'slot' | 'coinflip'
  bet: number
  multiplier: number
  payout: number
  net: number
  coins: number
  reels?: string[]
  outcome?: 'yazi' | 'tura'
  pick?: 'yazi' | 'tura'
  won: boolean
}

export function playGame(body: { game: 'slot' | 'coinflip'; bet: number; side?: 'yazi' | 'tura' }) {
  return authedRequest<{ result: GameResult }>('/api/games', 'POST', body)
}
