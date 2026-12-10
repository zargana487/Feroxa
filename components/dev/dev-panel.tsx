'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Check, KeyRound, Search, ShieldAlert, X } from 'lucide-react'
import { BadgeChips } from '@/components/economy/badge-chips'
import { BadgeIcon } from '@/components/economy/badge-icon'
import { BADGE_META, feroxyBadgeId, GRANTABLE_BADGES } from '@/lib/badges'
import { FEROXY_PLANS, FEROXY_TIERS, tierLabel, type FeroxyTier } from '@/lib/feroxy'
import type { DevUser } from '@/lib/server/dev'
import type { PaymentRequest } from '@/lib/server/profile-store'
import { cn } from '@/lib/utils'

const STORAGE_KEY = 'feroxabot_dev_session'
const INPUT =
  'w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-ring'
const BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-border px-3.5 py-2 text-sm font-medium transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring'
const PRIMARY =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; message: string }

async function devCall<T>(password: string, body: Record<string, unknown>): Promise<ApiResult<T>> {
  try {
    const response = await fetch('/api/dev', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-dev-password': password },
      body: JSON.stringify(body),
      cache: 'no-store',
    })
    const data = (await response.json().catch(() => ({}))) as T & { error?: string }
    if (!response.ok) return { ok: false, status: response.status, message: data.error ?? 'İşlem başarısız.' }
    return { ok: true, data }
  } catch {
    return { ok: false, status: 0, message: 'Sunucuya ulaşılamadı.' }
  }
}

export function DevPanel() {
  const [password, setPassword] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(true)

  const verify = useCallback(async (candidate: string) => {
    const result = await devCall<{ ok: true }>(candidate, { action: 'verify' })
    if (result.ok) {
      window.sessionStorage.setItem(STORAGE_KEY, candidate)
      setPassword(candidate)
      setError(null)
    } else {
      window.sessionStorage.removeItem(STORAGE_KEY)
      setError(result.message)
    }
    setChecking(false)
  }, [])

  useEffect(() => {
    const saved = window.sessionStorage.getItem(STORAGE_KEY)
    if (saved) void verify(saved)
    else setChecking(false)
  }, [verify])

  function submit(event: FormEvent) {
    event.preventDefault()
    setChecking(true)
    void verify(input)
  }

  if (!password) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-black px-4">
        <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-border bg-card p-6">
          <h1 className="inline-flex items-center gap-2 text-lg font-semibold">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
            Dev Panel
          </h1>
          <label htmlFor="dev-password" className="text-sm text-muted-foreground">
            Devam etmek için şifreyi gir.
          </label>
          <input
            id="dev-password"
            type="password"
            autoComplete="off"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            className={INPUT}
          />
          <button type="submit" disabled={checking || !input} className={PRIMARY}>
            Giriş
          </button>
          {error && (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          )}
        </form>
      </main>
    )
  }

  return (
    <PanelBody
      password={password}
      onLock={() => {
        window.sessionStorage.removeItem(STORAGE_KEY)
        setPassword(null)
        setInput('')
      }}
    />
  )
}

function PanelBody({ password, onLock }: { password: string; onLock: () => void }) {
  const [query, setQuery] = useState('')
  const [users, setUsers] = useState<DevUser[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [requests, setRequests] = useState<PaymentRequest[]>([])
  const selected = users.find((user) => user.accountId === selectedId) ?? null

  const loadRequests = useCallback(async () => {
    const result = await devCall<{ requests: PaymentRequest[] }>(password, { action: 'requests' })
    if (result.ok) setRequests(result.data.requests)
  }, [password])

  useEffect(() => {
    void loadRequests()
  }, [loadRequests])

  async function search(event?: FormEvent) {
    event?.preventDefault()
    setMessage(null)
    const result = await devCall<{ users: DevUser[] }>(password, { action: 'search', query })
    if (!result.ok) {
      setMessage(result.message)
      return
    }
    setUsers(result.data.users)
    setSelectedId(result.data.users[0]?.accountId ?? null)
    if (result.data.users.length === 0) setMessage('Kullanıcı bulunamadı.')
  }

  async function run(body: Record<string, unknown>, success: string) {
    setMessage(null)
    const result = await devCall<{ user: DevUser }>(password, body)
    if (!result.ok) {
      setMessage(result.message)
      return
    }
    setUsers((current) => current.map((user) => (user.accountId === result.data.user.accountId ? result.data.user : user)))
    setMessage(success)
  }

  async function resolveRequest(requestId: string, decision: 'approve' | 'reject') {
    const result = await devCall<{ requests: PaymentRequest[] }>(password, { action: 'resolve_request', requestId, decision })
    if (!result.ok) {
      setMessage(result.message)
      return
    }
    setRequests(result.data.requests)
    setMessage(decision === 'approve' ? 'Ödeme onaylandı, Feroxy ve Jeton eklendi.' : 'İstek reddedildi.')
  }

  return (
    <div className="min-h-dvh bg-black text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <h1 className="inline-flex items-center gap-2 text-base font-semibold">
            <ShieldAlert className="h-5 w-5 text-amber-300" aria-hidden="true" />
            Dev Panel
          </h1>
          <button type="button" onClick={onLock} className={BUTTON}>
            Kilitle
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6">
        <form onSubmit={search} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 sm:flex-row">
          <label htmlFor="dev-search" className="sr-only">
            Kullanıcı kimliği veya kullanıcı adı
          </label>
          <input
            id="dev-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Kullanıcı kimliği (ID) veya kullanıcı adı"
            className={INPUT}
          />
          <button type="submit" className={PRIMARY}>
            <Search className="h-4 w-4" aria-hidden="true" />
            Ara
          </button>
        </form>

        {message && (
          <p role="status" className="rounded-xl border border-border bg-secondary px-4 py-3 text-sm">
            {message}
          </p>
        )}

        {users.length > 1 && (
          <ul className="flex flex-wrap gap-2" aria-label="Sonuçlar">
            {users.map((user) => (
              <li key={user.accountId}>
                <button
                  type="button"
                  onClick={() => setSelectedId(user.accountId)}
                  className={cn(BUTTON, user.accountId === selectedId && 'bg-secondary')}
                >{`@${user.activeUsername}`}</button>
              </li>
            ))}
          </ul>
        )}

        {selected && <UserCard user={selected} run={run} />}

        <section aria-labelledby="requests-title" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="requests-title" className="text-base font-semibold">
              PayPal / Papara ödeme bildirimleri
            </h2>
            <button type="button" onClick={() => void loadRequests()} className={BUTTON}>
              Yenile
            </button>
          </div>
          {requests.length === 0 ? (
            <p className="text-sm text-muted-foreground">Bildirim yok.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {requests.map((request) => (
                <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm">
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium">{`@${request.username} · ${request.method === 'paypal' ? 'PayPal' : 'Papara'} · ${FEROXY_PLANS[request.plan].label}`}</span>
                    <span className="break-all text-xs text-muted-foreground">{`Ref: ${request.reference} · ${new Date(request.createdAt).toLocaleString('tr-TR')}`}</span>
                    <span className="break-all font-mono text-[11px] text-muted-foreground">{request.accountId}</span>
                  </div>
                  {request.status === 'pending' ? (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => void resolveRequest(request.id, 'approve')} className={BUTTON}>
                        <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                        Onayla
                      </button>
                      <button type="button" onClick={() => void resolveRequest(request.id, 'reject')} className={BUTTON}>
                        <X className="h-4 w-4 text-red-400" aria-hidden="true" />
                        Reddet
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">{request.status === 'approved' ? 'Onaylandı' : 'Reddedildi'}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}

type RunFn = (body: Record<string, unknown>, success: string) => Promise<void>

function UserCard({ user, run }: { user: DevUser; run: RunFn }) {
  const [withBonus, setWithBonus] = useState(true)
  const [coins, setCoins] = useState('')
  const base = { accountId: user.accountId }
  const coinAmount = Number(coins)

  return (
    <section aria-label={`@${user.activeUsername}`} className="flex flex-col gap-7 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <header className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{`@${user.activeUsername}`}</h2>
        <p className="break-all font-mono text-xs text-muted-foreground">{`ID: ${user.accountId}`}</p>
        <p className="text-sm text-muted-foreground">
          {`${user.email} · Kayıt sırası #${user.joinOrder} · ${user.coins.toLocaleString('tr-TR')} Jeton · İsimler: ${user.handles.join(', ')}`}
        </p>
        <BadgeChips badges={user.badges} />
        <p className="text-sm">
          {user.feroxy.active
            ? `Feroxy aktif · ${user.feroxy.daysLeft} gün kaldı · ${user.feroxy.dayNumber}. gün`
            : 'Feroxy aktif değil'}
          {user.feroxy.tier ? ` · Rozet: ${tierLabel(user.feroxy.tier)}${user.manualTier ? ' (elle)' : ''}` : ''}
        </p>
      </header>

      <section aria-labelledby="dev-feroxy" className="flex flex-col gap-3">
        <h3 id="dev-feroxy" className="text-sm font-semibold">
          Ücretsiz Feroxy ver
        </h3>
        <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={withBonus} onChange={(event) => setWithBonus(event.target.checked)} className="h-4 w-4 accent-fuchsia-500" />
          Jeton bonusu da ekle (+150K aylık / +300K yıllık)
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={PRIMARY}
            onClick={() => void run({ ...base, action: 'grant_feroxy', plan: 'monthly', bonus: withBonus }, 'Aylık Feroxy (30 gün) verildi.')}
          >
            Ücretsiz Aylık Feroxy (30 Gün)
          </button>
          <button
            type="button"
            className={PRIMARY}
            onClick={() => void run({ ...base, action: 'grant_feroxy', plan: 'yearly', bonus: withBonus }, 'Yıllık Feroxy (365 gün) verildi.')}
          >
            Ücretsiz Yıllık Feroxy (365 Gün)
          </button>
          <button type="button" className={BUTTON} onClick={() => void run({ ...base, action: 'revoke_feroxy' }, 'Feroxy kaldırıldı.')}>
            Feroxy&apos;yi Kaldır
          </button>
        </div>
      </section>

      <section aria-labelledby="dev-tier" className="flex flex-col gap-3">
        <h3 id="dev-tier" className="text-sm font-semibold">
          Feroxy rozet kademesi (elle)
        </h3>
        <div className="flex flex-wrap gap-2">
          {FEROXY_TIERS.map((tier) => (
            <button
              key={tier.id}
              type="button"
              onClick={() => void run({ ...base, action: 'set_tier', tier: tier.id satisfies FeroxyTier }, `${tier.label} olarak ayarlandı.`)}
              className={cn(BUTTON, user.manualTier === tier.id && 'bg-secondary')}
            >
              <BadgeIcon id={feroxyBadgeId(tier.id)} size={20} />
              {tier.label}
            </button>
          ))}
          <button type="button" className={BUTTON} onClick={() => void run({ ...base, action: 'set_tier', tier: '' }, 'Otomatik kademeye dönüldü.')}>
            Otomatiğe dön
          </button>
        </div>
      </section>

      <section aria-labelledby="dev-badges" className="flex flex-col gap-3">
        <h3 id="dev-badges" className="text-sm font-semibold">
          Rozetler
        </h3>
        <ul className="grid gap-2 sm:grid-cols-2">
          {GRANTABLE_BADGES.map((badge) => {
            const has = user.badges.includes(badge)
            return (
              <li key={badge} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                <span className="flex min-w-0 items-center gap-2 text-sm">
                  <BadgeIcon id={badge} size={26} />
                  <span className="truncate">{BADGE_META[badge].label}</span>
                  <span className={cn('text-xs', has ? 'text-emerald-400' : 'text-muted-foreground')}>{has ? 'var' : 'yok'}</span>
                </span>
                <span className="flex gap-1.5">
                  <button type="button" className={BUTTON} onClick={() => void run({ ...base, action: 'badge', badge, mode: 'grant' }, `${BADGE_META[badge].label} verildi.`)}>
                    Ver
                  </button>
                  <button type="button" className={BUTTON} onClick={() => void run({ ...base, action: 'badge', badge, mode: 'revoke' }, `${BADGE_META[badge].label} alındı.`)}>
                    Al
                  </button>
                  <button type="button" className={BUTTON} onClick={() => void run({ ...base, action: 'badge', badge, mode: 'reset' }, `${BADGE_META[badge].label} otomatiğe döndü.`)}>
                    Sıfırla
                  </button>
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="dev-coins" className="flex flex-col gap-3">
        <h3 id="dev-coins" className="text-sm font-semibold">
          Jeton ekle / çıkar
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="dev-coin-amount" className="sr-only">
            Jeton miktarı
          </label>
          <input
            id="dev-coin-amount"
            type="number"
            inputMode="numeric"
            value={coins}
            onChange={(event) => setCoins(event.target.value)}
            placeholder="Miktar"
            className={cn(INPUT, 'w-48')}
          />
          <button
            type="button"
            disabled={!Number.isInteger(coinAmount) || coinAmount <= 0}
            className={BUTTON}
            onClick={() => void run({ ...base, action: 'coins', amount: Math.abs(coinAmount) }, `${Math.abs(coinAmount).toLocaleString('tr-TR')} Jeton eklendi.`)}
          >
            Ekle
          </button>
          <button
            type="button"
            disabled={!Number.isInteger(coinAmount) || coinAmount <= 0}
            className={BUTTON}
            onClick={() => void run({ ...base, action: 'coins', amount: -Math.abs(coinAmount) }, `${Math.abs(coinAmount).toLocaleString('tr-TR')} Jeton çıkarıldı.`)}
          >
            Çıkar
          </button>
        </div>
      </section>
    </section>
  )
}
