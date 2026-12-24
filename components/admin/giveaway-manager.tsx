'use client'

import { useState, type FormEvent } from 'react'
import { Flag, Gift, Loader2, Plus, Trophy } from 'lucide-react'
import {
  ADMIN_CARD,
  ADMIN_DANGER_BUTTON,
  ADMIN_EMPTY,
  ADMIN_INPUT,
  ADMIN_LABEL,
  ADMIN_PRIMARY,
} from '@/components/admin/admin-ui'
import { formatAdminDate, type AdminSnapshot } from '@/lib/admin'
import { runAdminAction } from '@/lib/admin-client'
import {
  GIVEAWAY_PRIZE_MAX,
  GIVEAWAY_STATUS_LABELS,
  GIVEAWAY_TITLE_MAX,
  type StoreGiveaway,
} from '@/lib/store'
import { cn } from '@/lib/utils'

type Feedback = { tone: 'ok' | 'error'; text: string } | null

type GiveawayManagerProps = {
  giveaways: StoreGiveaway[]
  onSnapshot: (snapshot: AdminSnapshot) => void
  onUnauthorized: () => void
}

export function GiveawayManager({ giveaways, onSnapshot, onUnauthorized }: GiveawayManagerProps) {
  const [title, setTitle] = useState('')
  const [prize, setPrize] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<Feedback>(null)

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedTitle = title.trim()
    const trimmedPrize = prize.trim()
    if (trimmedTitle.length < 2) {
      setFeedback({ tone: 'error', text: 'Çekiliş başlığı en az 2 karakter olmalı.' })
      return
    }
    if (trimmedPrize.length < 2) {
      setFeedback({ tone: 'error', text: 'Ödül en az 2 karakter olmalı.' })
      return
    }

    setPending('create')
    setFeedback(null)
    const result = await runAdminAction({ action: 'giveaway_create', title: trimmedTitle, prize: trimmedPrize })
    setPending(null)

    if (!result.ok) {
      if (result.unauthorized) onUnauthorized()
      setFeedback({ tone: 'error', text: result.message })
      return
    }

    onSnapshot(result.snapshot)
    setTitle('')
    setPrize('')
    setFeedback({ tone: 'ok', text: `${trimmedTitle} çekilişi başlatıldı.` })
  }

  async function end(giveaway: StoreGiveaway) {
    setPending(giveaway.id)
    setFeedback(null)
    const result = await runAdminAction({ action: 'giveaway_end', id: giveaway.id })
    setPending(null)

    if (!result.ok) {
      if (result.unauthorized) onUnauthorized()
      setFeedback({ tone: 'error', text: result.message })
      return
    }

    onSnapshot(result.snapshot)
    setFeedback({ tone: 'ok', text: `${giveaway.title} çekilişi sonlandırıldı.` })
  }

  return (
    <section aria-labelledby="giveaway-manager-title" className={cn(ADMIN_CARD, 'overflow-hidden')}>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-fuchsia-400/25 bg-fuchsia-400/10 text-fuchsia-200">
            <Gift className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 id="giveaway-manager-title" className="text-base font-semibold tracking-tight">
              Çekiliş Yönetimi
            </h2>
            <p className="max-w-xl text-sm leading-5 text-muted-foreground text-pretty">
              Yeni çekiliş başlat veya aktif çekilişleri sonlandır. Sonlandırılan çekilişler arşive taşınır.
            </p>
          </div>
        </div>
        <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[11px] tabular-nums text-muted-foreground">
          {`${giveaways.filter((giveaway) => giveaway.status === 'active').length} aktif`}
        </span>
      </header>

      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <form onSubmit={create} aria-label="Çekiliş oluşturma formu" className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="giveaway-title" className={ADMIN_LABEL}>
              Çekiliş Başlığı
            </label>
            <input
              id="giveaway-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Örn. Feroxy Yıllık Çekilişi"
              maxLength={GIVEAWAY_TITLE_MAX}
              autoComplete="off"
              disabled={pending !== null}
              className={ADMIN_INPUT}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="giveaway-prize" className={ADMIN_LABEL}>
              Ödül
            </label>
            <input
              id="giveaway-prize"
              value={prize}
              onChange={(event) => setPrize(event.target.value)}
              placeholder="Örn. 1 Yıllık Feroxy"
              maxLength={GIVEAWAY_PRIZE_MAX}
              autoComplete="off"
              disabled={pending !== null}
              className={ADMIN_INPUT}
            />
          </div>

          <button
            type="submit"
            disabled={pending !== null || title.trim().length === 0 || prize.trim().length === 0}
            className={ADMIN_PRIMARY}
          >
            {pending === 'create' ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="size-4" aria-hidden="true" />
            )}
            Çekiliş Oluştur
          </button>

          {feedback && (
            <p
              role={feedback.tone === 'error' ? 'alert' : 'status'}
              className={cn(
                'rounded-xl border px-3 py-2.5 text-sm leading-5',
                feedback.tone === 'error'
                  ? 'border-red-500/25 bg-red-500/5 text-red-200'
                  : 'border-emerald-500/25 bg-emerald-500/5 text-emerald-200',
              )}
            >
              {feedback.text}
            </p>
          )}
        </form>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Çekilişler</h3>
            <span className="text-xs text-muted-foreground">Aktif çekilişler üstte görünür.</span>
          </div>

          {giveaways.length === 0 ? (
            <p className={ADMIN_EMPTY}>Henüz çekiliş yok. Soldaki formdan ilk çekilişi oluşturabilirsin.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
              {giveaways.map((giveaway) => {
                const active = giveaway.status === 'active'
                return (
                  <li key={giveaway.id} className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={cn(
                          'flex size-10 shrink-0 items-center justify-center rounded-xl border',
                          active
                            ? 'border-fuchsia-400/25 bg-fuchsia-400/10 text-fuchsia-200'
                            : 'border-border bg-secondary/50 text-muted-foreground',
                        )}
                      >
                        {active ? (
                          <Gift className="size-5" aria-hidden="true" />
                        ) : (
                          <Trophy className="size-5" aria-hidden="true" />
                        )}
                      </span>
                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={cn('text-sm font-medium', !active && 'text-muted-foreground')}>
                            {giveaway.title}
                          </span>
                          <span
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium',
                              active
                                ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
                                : 'border-border bg-secondary/60 text-muted-foreground',
                            )}
                          >
                            <span
                              className={cn(
                                'size-1.5 rounded-full',
                                active ? 'bg-emerald-400' : 'bg-muted-foreground',
                              )}
                              aria-hidden="true"
                            />
                            {GIVEAWAY_STATUS_LABELS[giveaway.status]}
                          </span>
                        </div>
                        <p className="text-xs leading-5 text-muted-foreground">
                          <span className="font-medium text-foreground/80">Ödül:</span> {giveaway.prize}
                        </p>
                        <p className="text-[11px] leading-5 text-muted-foreground">
                          {giveaway.status === 'ended' && giveaway.endedAt
                            ? `Bitiş: ${formatAdminDate(giveaway.endedAt)}`
                            : `Başlangıç: ${formatAdminDate(giveaway.createdAt)}`}
                        </p>
                      </div>
                    </div>

                    {active && (
                      <button
                        type="button"
                        onClick={() => void end(giveaway)}
                        disabled={pending !== null}
                        aria-label={`${giveaway.title} çekilişini sonlandır`}
                        className={ADMIN_DANGER_BUTTON}
                      >
                        {pending === giveaway.id ? (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Flag className="size-3.5" aria-hidden="true" />
                        )}
                        Sonlandır
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
