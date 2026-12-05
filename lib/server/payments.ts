import { createHmac, timingSafeEqual } from 'node:crypto'
import { randomUUID } from 'node:crypto'
import { FEROXY_PLANS, isFeroxyPlanId, type FeroxyPlanId } from '@/lib/feroxy'
import { AccountError, requireAccountByToken } from '@/lib/server/accounts'
import { activatePaidPlan } from '@/lib/server/feroxy'
import { lookupAccount, mutateState, readState } from '@/lib/server/profile-store'

const NOWPAYMENTS_API = 'https://api.nowpayments.io/v1'
const MAX_PROCESSED = 100
const MAX_REQUESTS = 300
const SUPPORTED_COINS = ['ltc', 'btc'] as const

export type CryptoCoin = (typeof SUPPORTED_COINS)[number]

export function isCryptoCoin(value: unknown): value is CryptoCoin {
  return typeof value === 'string' && (SUPPORTED_COINS as readonly string[]).includes(value)
}

export type CryptoInvoice = {
  paymentId: string
  address: string
  amount: number
  currency: string
  plan: FeroxyPlanId
  priceEur: number
}

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://feroxabot.com').replace(/\/$/, '')
}

// order_id = hesapKimliği:plan:zaman. Webhook bu kimlikle hesabı ve planı bulur.
function buildOrderId(accountId: string, plan: FeroxyPlanId): string {
  return `${accountId}:${plan}:${Date.now()}`
}

export function parseOrderId(orderId: unknown): { accountId: string; plan: FeroxyPlanId } | null {
  if (typeof orderId !== 'string') return null
  const [accountId, plan] = orderId.split(':')
  return accountId && isFeroxyPlanId(plan) ? { accountId, plan } : null
}

export async function createCryptoInvoice(token: string, planInput: string, coin: string): Promise<CryptoInvoice> {
  if (!isFeroxyPlanId(planInput)) throw new AccountError(400, 'Geçersiz plan.')
  if (!isCryptoCoin(coin)) throw new AccountError(400, 'Yalnızca LTC ve BTC desteklenir.')

  const apiKey = process.env.NOWPAYMENTS_API_KEY
  if (!apiKey) throw new AccountError(503, 'Kripto ödemesi henüz yapılandırılmadı.')

  const state = await readState()
  const account = requireAccountByToken(state, token)
  const plan = FEROXY_PLANS[planInput]

  const response = await fetch(`${NOWPAYMENTS_API}/payment`, {
    method: 'POST',
    headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      price_amount: plan.priceEur,
      price_currency: 'eur',
      pay_currency: coin,
      order_id: buildOrderId(account.id, planInput),
      order_description: `${plan.label} - @${account.activeUsername}`,
      ipn_callback_url: `${siteUrl()}/api/nowpayments/webhook`,
    }),
  })

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>
  if (!response.ok || typeof data.pay_address !== 'string') {
    console.error('NOWPayments payment creation failed:', response.status, data)
    throw new AccountError(502, 'Ödeme oluşturulamadı. Biraz sonra tekrar dene.')
  }

  return {
    paymentId: String(data.payment_id),
    address: data.pay_address,
    amount: Number(data.pay_amount),
    currency: String(data.pay_currency ?? coin).toUpperCase(),
    plan: planInput,
    priceEur: plan.priceEur,
  }
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys)
  if (value && typeof value === 'object') {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((sorted, key) => {
        sorted[key] = sortKeys((value as Record<string, unknown>)[key])
        return sorted
      }, {})
  }
  return value
}

// NOWPayments imzası: anahtarları sıralanmış JSON'un HMAC-SHA512'si (IPN secret ile).
export function verifyIpnSignature(body: unknown, signature: string | null): boolean {
  const secret = process.env.NOWPAYMENTS_IPN_SECRET
  if (!secret || !signature) return false
  const expected = createHmac('sha512', secret).update(JSON.stringify(sortKeys(body))).digest('hex')
  const a = Buffer.from(expected)
  const b = Buffer.from(signature.toLowerCase())
  return a.length === b.length && timingSafeEqual(a, b)
}

export type IpnOutcome = 'activated' | 'ignored' | 'duplicate'

export async function handleIpn(body: Record<string, unknown>): Promise<IpnOutcome> {
  // Yalnızca tam ödenmiş ('finished') işlemler üyelik verir.
  if (body.payment_status !== 'finished') return 'ignored'

  const order = parseOrderId(body.order_id)
  const paymentId = body.payment_id !== undefined ? String(body.payment_id) : ''
  if (!order || !paymentId) return 'ignored'

  const plan = FEROXY_PLANS[order.plan]
  const paidEnough =
    String(body.price_currency).toLowerCase() === 'eur' &&
    Number(body.price_amount) + 0.001 >= plan.priceEur &&
    Number(body.actually_paid) + 1e-12 >= Number(body.pay_amount) * 0.98
  if (!paidEnough) return 'ignored'

  return mutateState((state) => {
    const account = lookupAccount(state, order.accountId)
    if (!account) return 'ignored' as const
    const processed = account.processedPayments ?? []
    if (processed.includes(paymentId)) return 'duplicate' as const

    activatePaidPlan(account, order.plan, 'Kripto')
    account.processedPayments = [...processed, paymentId].slice(-MAX_PROCESSED)
    return 'activated' as const
  })
}

export async function submitManualPayment(
  token: string,
  method: string,
  planInput: string,
  reference: string,
): Promise<void> {
  if (method !== 'paypal' && method !== 'papara') throw new AccountError(400, 'Geçersiz ödeme yöntemi.')
  if (!isFeroxyPlanId(planInput)) throw new AccountError(400, 'Geçersiz plan.')
  const paymentMethod: 'paypal' | 'papara' = method
  const cleaned = reference.trim().slice(0, 120)
  if (cleaned.length < 4) throw new AccountError(422, 'İşlem numarasını veya gönderen bilgisini gir.')

  await mutateState((state) => {
    const account = requireAccountByToken(state, token)
    const list = state.paymentRequests ?? []
    const pending = list.filter((item) => item.accountId === account.id && item.status === 'pending')
    if (pending.length >= 3) throw new AccountError(429, 'Bekleyen ödeme bildirimlerin zaten var.')

    state.paymentRequests = [
      ...list,
      {
        id: randomUUID(),
        accountId: account.id,
        username: account.activeUsername,
        method: paymentMethod,
        plan: planInput,
        reference: cleaned,
        createdAt: new Date().toISOString(),
        status: 'pending' as const,
      },
    ].slice(-MAX_REQUESTS)
  })
}
