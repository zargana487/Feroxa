'use client'
import { useState, type FormEvent } from 'react'
import { Ticket, Plus, Trash2, Check } from 'lucide-react'
import { BadgeChips } from '@/components/economy/badge-chips'
import { BadgeIcon } from '@/components/economy/badge-icon'
import { BADGE_META, feroxyBadgeId, GRANTABLE_BADGES } from '@/lib/badges'
import { FEROXY_PLANS, FEROXY_TIERS, tierLabel, type FeroxyTier } from '@/lib/feroxy'
import type { DevUser } from '@/lib/server/dev'
import type { PaymentRequest, PromoCode } from '@/lib/server/profile-store'
import { cn } from '@/lib/utils'

const STORAGE_KEY = 'feroxabot_dev_session'
const INPUT = 'w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-ring'
const BUTTON = 'inline-flex items-center justify-center gap-2 rounded-xl border border-border px-3.5 py-2 text-sm font-medium transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring'
const PRIMARY = 'inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; message: string }

async function devCall<T>(password: string, body: Record<string, unknown>): Promise<ApiResult<T>> {
  try {
    const r = await fetch('/api/dev', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-dev-password': password }, body: JSON.stringify(body), cache: 'no-store' })
    const d = (await r.json().catch(() => ({}))) as T & { error?: string }
    return r.ok ? { ok: true, data: d } : { ok: false, status: r.status, message: d.error ?? 'İşlem başarısız.' }
  } catch {
    return { ok: false, status: 0, message: 'Sunucuya ulaşılamadı.' }
  }
}

export function DevPanel() {
  // ... (verify, submit, useEffect – aynı)
  if (!password) { /* şifre ekranı */ return /* ... */ }
  return <PanelBody password={password} onLock={/* ... */} />
}

function PanelBody({ password, onLock }: { password: string; onLock: () => void }) {
  const [query, setQuery] = useState('')
  const [users, setUsers] = useState<DevUser[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [requests, setRequests] = useState<PaymentRequest[]>([])
  const [promos, setPromos] = useState<PromoCode[]>([])
  const [promoCode, setPromoCode] = useState('')
  const [promoDays, setPromoDays] = useState('30')
  const [promoMaxUses, setPromoMaxUses] = useState('5')

  const loadData = useCallback(async () => {
    const [req, promo] = await Promise.all([
      devCall<{ requests: PaymentRequest[] }>(password, { action: 'requests' }),
      devCall<{ promos: PromoCode[] }>(password, { action: 'promos' }),
    ])
    if (req.ok) setRequests(req.data.requests)
    if (promo.ok) setPromos(promo.data.promos)
  }, [password])

  useEffect(() => { void loadData() }, [loadData])

  async function search() { /* ... */ }
  async function run(body: Record<string, unknown>, success: string) { /* ... */ }
  async function handleCreatePromo(e: FormEvent) { /* ... */ }
  async function handleDeletePromo(code: string) { /* ... */ }
  async function resolveRequest(...) { /* ... */ }

  return (
    <div className="min-h-dvh bg-black text-foreground">
      {/* header */}
      <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6">
        {/* search */}
        <form onSubmit={search} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 sm:flex-row">
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Kullanıcı ID veya isim" className={INPUT} />
          <button type="submit" className={PRIMARY}>Ara</button>
        </form>

        {/* users list */}
        {users.length > 1 && <ul className="flex flex-wrap gap-2">{users.map(u => <li key={u.accountId}><button onClick={() => setSelectedId(u.accountId)} className={cn(BUTTON, u.accountId === selectedId && 'bg-secondary')}>{`#\( {u.joinOrder} @ \){u.activeUsername}`}</button></li>)}</ul>}

        {selected && <UserCard user={selected} run={run} />}

        {/* PROMO KODU BÖLÜMÜ – EN ÖNEMLİ */}
        <section className="flex flex-col gap-4 rounded-2xl border border-fuchsia-500/40 bg-card p-5">
          <h2 className="inline-flex items-center gap-2 text-base font-semibold text-fuchsia-300">
            <Ticket className="h-5 w-5" aria-hidden="true" />
            Feroxy Promosyon Kodu Oluştur
          </h2>
          <form onSubmit={handleCreatePromo} className="grid gap-3 sm:grid-cols-4">
            <input value={promoCode} onChange={e => setPromoCode(e.target.value.toUpperCase())} placeholder="Kod (örn: FEROXA5)" className={INPUT} />
            <input type="number" min={1} max={3650} value={promoDays} onChange={e => setPromoDays(e.target.value)} placeholder="Gün (30 = 1 Ay)" className={INPUT} />
            <input type="number" min={1} max={10000} value={promoMaxUses} onChange={e => setPromoMaxUses(e.target.value)} placeholder="Kişi limiti" className={INPUT} />
            <button type="submit" className={PRIMARY}>Kod Oluştur</button>
          </form>

          <div className="mt-4">
            <h3 className="text-sm font-semibold mb-2">Oluşturulan Kodlar</h3>
            {promos.map(p => (
              <div key={p.code} className="flex items-center justify-between bg-secondary/30 px-4 py-2 rounded-xl mb-2">
                <span className="font-mono text-fuchsia-300">{p.code} • {p.days} gün • {p.maxUses} kullanım</span>
                <button onClick={() => void handleDeletePromo(p.code)} className={cn(BUTTON, 'text-red-400')}>Sil</button>
              </div>
            ))}
          </div>
        </section>

        {/* diğer bölümler (requests, user card vb.) aynı kalıyor – istersen tamını istersen söyle */}
      </main>
    </div>
  )
  }
