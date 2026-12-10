'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Bitcoin, Check, Copy, CreditCard, ExternalLink, Landmark, Loader2, ShieldCheck, Wallet, X } from 'lucide-react'
import { FEROXY_PLANS, type FeroxyPlanId } from '@/lib/feroxy'
import { createCryptoInvoice, submitManualPayment, type CryptoInvoice } from '@/lib/feroxy-client'
import { fetchWallet } from '@/lib/economy-client'
import { cn } from '@/lib/utils'

type CheckoutModalProps = {
  plan: FeroxyPlanId
  onClose: () => void
  onPaid: () => void
}

type TabId = 'card' | 'paypal' | 'papara' | 'crypto'

const TABS: { id: TabId; label: string; icon: typeof CreditCard }[] = [
  { id: 'card', label: 'Card (Mastercard / Visa)', icon: CreditCard },
  { id: 'paypal', label: 'PayPal', icon: Wallet },
  { id: 'papara', label: 'Papara', icon: Landmark },
  { id: 'crypto', label: 'Crypto / Trust Wallet', icon: Bitcoin },
]

const INPUT =
  'w-full rounded-xl border border-[#3f4147] bg-[#1e1f22] px-3.5 py-3 text-sm text-white placeholder:text-[#80848e] focus-visible:outline-2 focus-visible:outline-[#5865f2]'
const PRIMARY =
  'inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5865f2] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#4752c4] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

const PAYPAL_LINK = process.env.NEXT_PUBLIC_PAYPAL_LINK ?? ''
const PAPARA_NO = process.env.NEXT_PUBLIC_PAPARA_NO ?? ''
const EUR_TRY_RATE = Number(process.env.NEXT_PUBLIC_EUR_TRY_RATE ?? '')
const CARD_CHECKOUT_URLS: Record<FeroxyPlanId, string> = {
  monthly: process.env.NEXT_PUBLIC_CARD_CHECKOUT_URL_MONTHLY ?? '',
  yearly: process.env.NEXT_PUBLIC_CARD_CHECKOUT_URL_YEARLY ?? '',
}

function detectBrand(digits: string): 'visa' | 'mastercard' | null {
  if (digits.startsWith('4')) return 'visa'
  const two = Number(digits.slice(0, 2))
  if (digits.length >= 2 && two >= 51 && two <= 55) return 'mastercard'
  const four = Number(digits.slice(0, 4))
  if (digits.length >= 4 && four >= 2221 && four <= 2720) return 'mastercard'
  return null
}

function luhn(digits: string): boolean {
  if (digits.length < 13) return false
  let sum = 0
  let double = false
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let value = Number(digits[index])
    if (double) {
      value *= 2
      if (value > 9) value -= 9
    }
    sum += value
    double = !double
  }
  return sum % 10 === 0
}

function expiryValid(value: string): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(value)
  if (!match) return false
  const month = Number(match[1])
  const year = 2000 + Number(match[2])
  if (month < 1 || month > 12) return false
  const now = new Date()
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1)
}

function BrandMark({ brand }: { brand: 'visa' | 'mastercard' | null }) {
  if (brand === 'visa') {
    return <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-black italic tracking-tight text-[#1a1f71]">VISA</span>
  }
  if (brand === 'mastercard') {
    return (
      <span aria-label="Mastercard" className="relative block h-5 w-8">
        <span className="absolute left-0 top-0 h-5 w-5 rounded-full bg-[#eb001b]" />
        <span className="absolute right-0 top-0 h-5 w-5 rounded-full bg-[#f79e1b] mix-blend-screen" />
      </span>
    )
  }
  return <CreditCard className="h-5 w-5 text-[#80848e]" aria-hidden="true" />
}

export function CheckoutModal({ plan, onClose, onPaid }: CheckoutModalProps) {
  const config = FEROXY_PLANS[plan]
  const [tab, setTab] = useState<TabId>('card')

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[#2b2d31] bg-[#313338] text-[#dbdee1] shadow-2xl sm:rounded-2xl"
      >
        <header className="flex items-start justify-between gap-4 bg-[#2b2d31] px-5 py-4">
          <div>
            <h2 id="checkout-title" className="text-base font-semibold text-white">
              Buy Feroxy
            </h2>
            <p className="text-sm text-[#b5bac1]">{`${config.label} · ${config.priceLabel} · +${config.bonus.toLocaleString('en-US')} Coins`}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-[#b5bac1] transition hover:bg-[#3f4147] hover:text-white focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div role="tablist" aria-label="Payment method" className="grid grid-cols-2 gap-1 border-b border-[#1e1f22] bg-[#2b2d31] px-3 pb-3 sm:grid-cols-4">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                'flex flex-col items-center gap-1 rounded-lg px-2 py-2 text-center text-[11px] font-medium leading-tight transition focus-visible:outline-2 focus-visible:outline-white',
                tab === id ? 'bg-[#5865f2] text-white' : 'text-[#b5bac1] hover:bg-[#3f4147] hover:text-white',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="flex-1 overflow-y-auto px-5 py-5">
          {tab === 'card' && <CardTab plan={plan} />}
          {tab === 'paypal' && <PaypalTab plan={plan} />}
          {tab === 'papara' && <PaparaTab plan={plan} />}
          {tab === 'crypto' && <CryptoTab plan={plan} onPaid={onPaid} />}
        </div>
      </div>
    </div>
  )
}

function SecurityNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-lg bg-[#2b2d31] p-3 text-xs leading-5 text-[#b5bac1]">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

function CardTab({ plan }: { plan: FeroxyPlanId }) {
  const config = FEROXY_PLANS[plan]
  const [number, setNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvc, setCvc] = useState('')
  const [name, setName] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const digits = number.replace(/\D/g, '')
  const brand = detectBrand(digits)
  const checkoutUrl = CARD_CHECKOUT_URLS[plan]

  const errors = useMemo(
    () => ({
      number: digits.length > 0 && !luhn(digits) ? 'Invalid card number.' : '',
      expiry: expiry.length > 0 && !expiryValid(expiry) ? 'Invalid expiry date.' : '',
      cvc: cvc.length > 0 && cvc.length < 3 ? 'CVC must be 3 digits.' : '',
    }),
    [digits, expiry, cvc],
  )
  const complete = luhn(digits) && expiryValid(expiry) && cvc.length >= 3 && name.trim().length >= 3

  function formatNumber(value: string) {
    const only = value.replace(/\D/g, '').slice(0, 16)
    setNumber(only.replace(/(\d{4})(?=\d)/g, '$1 '))
  }

  function formatExpiry(value: string) {
    const only = value.replace(/\D/g, '').slice(0, 4)
    setExpiry(only.length > 2 ? `${only.slice(0, 2)}/${only.slice(2)}` : only)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!complete) return
    if (!checkoutUrl) {
      setNotice('Card payments are not enabled yet. For now, you can pay with PayPal, Papara, or crypto.')
      return
    }
    // Kart bilgileri hiçbir yere gönderilmez; ödeme sağlayıcının güvenli sayfasında tamamlanır.
    window.location.assign(checkoutUrl)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="cc-number" className="text-xs font-semibold uppercase tracking-wide text-[#b5bac1]">
          Card number
        </label>
        <div className="relative">
          <input
            id="cc-number"
            inputMode="numeric"
            autoComplete="cc-number"
            value={number}
            onChange={(event) => formatNumber(event.target.value)}
            placeholder="0000 0000 0000 0000"
            aria-invalid={Boolean(errors.number)}
            className={cn(INPUT, 'pr-14')}
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
            <BrandMark brand={brand} />
          </span>
        </div>
        {errors.number && <p className="text-xs text-red-400">{errors.number}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="cc-exp" className="text-xs font-semibold uppercase tracking-wide text-[#b5bac1]">
            Expiry
          </label>
          <input
            id="cc-exp"
            inputMode="numeric"
            autoComplete="cc-exp"
            value={expiry}
            onChange={(event) => formatExpiry(event.target.value)}
            placeholder="AA/YY"
            aria-invalid={Boolean(errors.expiry)}
            className={INPUT}
          />
          {errors.expiry && <p className="text-xs text-red-400">{errors.expiry}</p>}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="cc-cvc" className="text-xs font-semibold uppercase tracking-wide text-[#b5bac1]">
            CVC
          </label>
          <input
            id="cc-cvc"
            inputMode="numeric"
            autoComplete="cc-csc"
            value={cvc}
            onChange={(event) => setCvc(event.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="123"
            aria-invalid={Boolean(errors.cvc)}
            className={INPUT}
          />
          {errors.cvc && <p className="text-xs text-red-400">{errors.cvc}</p>}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="cc-name" className="text-xs font-semibold uppercase tracking-wide text-[#b5bac1]">
          Name on card
        </label>
        <input id="cc-name" autoComplete="cc-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="FULL NAME" className={INPUT} />
      </div>

      <SecurityNote>
        Your card details are not sent to or stored on this site. Payment is completed on the secure page of a payment
        provider such as Stripe or Lemon Squeezy.
      </SecurityNote>

      <button type="submit" disabled={!complete} className={PRIMARY}>
        <CreditCard className="h-4 w-4" aria-hidden="true" />
        {checkoutUrl ? `Continue to secure payment · ${config.priceLabel}` : `Pay · ${config.priceLabel}`}
      </button>
      {notice && (
        <p role="status" className="text-sm text-amber-300">
          {notice}
        </p>
      )}
    </form>
  )
}

function ManualReport({ method, plan }: { method: 'paypal' | 'papara'; plan: FeroxyPlanId }) {
  const [reference, setReference] = useState('')
  const [state, setState] = useState<{ ok: boolean; message: string } | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    const result = await submitManualPayment(method, plan, reference)
    setPending(false)
    setState(
      result.ok
        ? { ok: true, message: 'Notice received. Feroxy and your Coins will be added automatically once the payment is verified.' }
        : { ok: false, message: result.message },
    )
    if (result.ok) setReference('')
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 border-t border-[#1e1f22] pt-4">
      <label htmlFor={`ref-${method}`} className="text-xs font-semibold uppercase tracking-wide text-[#b5bac1]">
        I have paid — transaction ID / sender name
      </label>
      <input id={`ref-${method}`} value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Transaction ID or sender name" className={INPUT} />
      <button type="submit" disabled={pending || reference.trim().length < 4} className={PRIMARY}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}
        Submit payment notice
      </button>
      {state && (
        <p role="status" className={cn('text-sm', state.ok ? 'text-emerald-400' : 'text-red-400')}>
          {state.message}
        </p>
      )}
    </form>
  )
}

function PaypalTab({ plan }: { plan: FeroxyPlanId }) {
  const config = FEROXY_PLANS[plan]
  const link = PAYPAL_LINK
    ? /paypal\.me\//i.test(PAYPAL_LINK)
      ? `${PAYPAL_LINK.replace(/\/$/, '')}/${config.priceEur}EUR`
      : PAYPAL_LINK
    : ''

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-[#b5bac1]">
        {`Pay ${config.priceLabel} with PayPal. Don't forget to write your Feroxa Bot username in the note.`}
      </p>
      {link ? (
        <a href={link} target="_blank" rel="noopener noreferrer" className={PRIMARY}>
          Pay with PayPal
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      ) : (
        <p className="rounded-lg bg-[#2b2d31] p-3 text-sm text-amber-300">PayPal is not configured yet (NEXT_PUBLIC_PAYPAL_LINK).</p>
      )}
      {link && <ManualReport method="paypal" plan={plan} />}
    </div>
  )
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1500)
        } catch {
          setCopied(false)
        }
      }}
      aria-label={label}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#4e5058] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#6d6f78] focus-visible:outline-2 focus-visible:outline-white"
    >
      {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

function PaparaTab({ plan }: { plan: FeroxyPlanId }) {
  const config = FEROXY_PLANS[plan]
  const tryAmount = Number.isFinite(EUR_TRY_RATE) && EUR_TRY_RATE > 0 ? Math.ceil(config.priceEur * EUR_TRY_RATE) : null

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-[#b5bac1]">
        {`Send ${config.priceLabel}${tryAmount ? ` (≈ ${tryAmount.toLocaleString('tr-TR')} ₺)` : ''} with Papara. Write your Feroxa Bot username in the note.`}
      </p>
      {PAPARA_NO ? (
        <>
          <div className="flex items-center justify-between gap-3 rounded-xl bg-[#2b2d31] p-4">
            <div className="flex min-w-0 flex-col">
              <span className="text-xs uppercase tracking-wide text-[#b5bac1]">Papara number</span>
              <span className="break-all font-mono text-lg font-semibold text-white">{PAPARA_NO}</span>
            </div>
            <CopyButton value={PAPARA_NO} label="Copy Papara number" />
          </div>
          <ManualReport method="papara" plan={plan} />
        </>
      ) : (
        <p className="rounded-lg bg-[#2b2d31] p-3 text-sm text-amber-300">Papara is not configured yet (NEXT_PUBLIC_PAPARA_NO).</p>
      )}
    </div>
  )
}

function CryptoTab({ plan, onPaid }: { plan: FeroxyPlanId; onPaid: () => void }) {
  const config = FEROXY_PLANS[plan]
  const [coin, setCoin] = useState<'ltc' | 'btc'>('ltc')
  const [invoice, setInvoice] = useState<CryptoInvoice | null>(null)
  const [baseline, setBaseline] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [paid, setPaid] = useState(false)

  async function create() {
    setPending(true)
    setError(null)
    const before = await fetchWallet()
    const result = await createCryptoInvoice(plan, coin)
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setBaseline(before?.feroxy.until ?? null)
    setInvoice(result.data.invoice)
  }

  // Ödeme onaylanınca webhook Feroxy'yi açar; burada süre değişimini izleriz.
  useEffect(() => {
    if (!invoice || paid) return
    const timer = window.setInterval(async () => {
      const wallet = await fetchWallet()
      if (wallet && wallet.feroxy.until !== baseline && wallet.feroxy.active) {
        setPaid(true)
        onPaid()
      }
    }, 8000)
    return () => window.clearInterval(timer)
  }, [invoice, baseline, paid, onPaid])

  if (paid) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
          <Check className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="text-base font-semibold text-white">Payment confirmed!</p>
        <p className="text-sm text-[#b5bac1]">{`Feroxy is active and +${config.bonus.toLocaleString('en-US')} Coins were added to your account.`}</p>
      </div>
    )
  }

  const uri = invoice ? `${invoice.currency === 'BTC' ? 'bitcoin' : 'litecoin'}:${invoice.address}?amount=${invoice.amount}` : ''

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-[#b5bac1]">
        {`Pay ${config.priceLabel} in LTC or BTC. Payment goes directly to our Trust Wallet; once confirmed, Feroxy and +${config.bonus.toLocaleString('en-US')} Coins are added automatically.`}
      </p>

      {!invoice ? (
        <>
          <div role="radiogroup" aria-label="Cryptocurrency" className="grid grid-cols-2 gap-2">
            {(['ltc', 'btc'] as const).map((item) => (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={coin === item}
                onClick={() => setCoin(item)}
                className={cn(
                  'rounded-xl border px-4 py-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-white',
                  coin === item ? 'border-[#5865f2] bg-[#5865f2]/20 text-white' : 'border-[#3f4147] text-[#b5bac1] hover:bg-[#3f4147]',
                )}
              >
                {item === 'ltc' ? 'Litecoin (LTC)' : 'Bitcoin (BTC)'}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => void create()} disabled={pending} className={PRIMARY}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Create payment address
          </button>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-[#2b2d31] p-4">
            <div className="flex min-w-0 flex-col">
              <span className="text-xs uppercase tracking-wide text-[#b5bac1]">Amount to send</span>
              <span className="break-all font-mono text-lg font-semibold text-white">{`${invoice.amount} ${invoice.currency}`}</span>
            </div>
            <CopyButton value={String(invoice.amount)} label="Copy amount" />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl bg-[#2b2d31] p-4">
            <div className="flex min-w-0 flex-col">
              <span className="text-xs uppercase tracking-wide text-[#b5bac1]">Wallet address</span>
              <span className="break-all font-mono text-sm text-white">{invoice.address}</span>
            </div>
            <CopyButton value={invoice.address} label="Copy address" />
          </div>
          <a href={uri} className={PRIMARY}>
            <Wallet className="h-4 w-4" aria-hidden="true" />
            Open in Trust Wallet / wallet
          </a>
          <p role="status" className="flex items-center gap-2 text-xs text-[#b5bac1]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Waiting for payment… Send the exact amount; this window updates automatically after network confirmation.
          </p>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}
