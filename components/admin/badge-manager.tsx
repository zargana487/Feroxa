'use client'

import { useState, type FormEvent } from 'react'
import { BadgePlus, Loader2, Trash2 } from 'lucide-react'
import { BadgeIcon } from '@/components/economy/badge-icon'
import {
  ADMIN_CARD,
  ADMIN_DANGER_BUTTON,
  ADMIN_EMPTY,
  ADMIN_INPUT,
  ADMIN_LABEL,
  ADMIN_PRIMARY,
} from '@/components/admin/admin-ui'
import { formatAdminDate, type AdminBadgeGrant, type AdminSnapshot } from '@/lib/admin'
import { ADMIN_BADGES, BADGE_META, isAdminBadge, type AdminBadgeId } from '@/lib/badges'
import { runAdminAction } from '@/lib/admin-client'
import { cn } from '@/lib/utils'

type Feedback = { tone: 'ok' | 'error'; text: string } | null

type BadgeManagerProps = {
  grants: AdminBadgeGrant[]
  onSnapshot: (snapshot: AdminSnapshot) => void
  onUnauthorized: () => void
}

export function BadgeManager({ grants, onSnapshot, onUnauthorized }: BadgeManagerProps) {
  const [target, setTarget] = useState('')
  const [badge, setBadge] = useState<AdminBadgeId>('owner')
  const [pending, setPending] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<Feedback>(null)

  async function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = target.trim()
    if (!trimmed) {
      setFeedback({ tone: 'error', text: "Kullanıcı adı veya Discord ID'si gir." })
      return
    }

    setPending('assign')
    setFeedback(null)
    const result = await runAdminAction({ action: 'badge_assign', target: trimmed, badge })
    setPending(null)

    if (!result.ok) {
      if (result.unauthorized) onUnauthorized()
      setFeedback({ tone: 'error', text: result.message })
      return
    }

    onSnapshot(result.snapshot)
    setTarget('')
    setFeedback({ tone: 'ok', text: `${BADGE_META[badge].label} rozeti atandı.` })
  }

  async function remove(grant: AdminBadgeGrant) {
    setPending(grant.id)
    setFeedback(null)
    const result = await runAdminAction({ action: 'badge_remove', grantId: grant.id })
    setPending(null)

    if (!result.ok) {
      if (result.unauthorized) onUnauthorized()
      setFeedback({ tone: 'error', text: result.message })
      return
    }

    onSnapshot(result.snapshot)
    setFeedback({
      tone: 'ok',
      text: `${BADGE_META[grant.badge].label} rozeti @${grant.username} kullanıcısından kaldırıldı.`,
    })
  }

  return (
    <section aria-labelledby="badge-manager-title" className={cn(ADMIN_CARD, 'overflow-hidden')}>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/10 text-amber-200">
            <BadgePlus className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 id="badge-manager-title" className="text-base font-semibold tracking-tight">
              Rozet Yönetimi
            </h2>
            <p className="max-w-xl text-sm leading-5 text-muted-foreground text-pretty">
              Kullanıcılara Owner Crown, VIP, Güvenilir Satıcı veya Deneme Sürümü rozeti ata.
            </p>
          </div>
        </div>
        <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[11px] tabular-nums text-muted-foreground">
          {`${grants.length} atama`}
        </span>
      </header>

      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <form onSubmit={assign} aria-label="Rozet atama formu" className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="badge-target" className={ADMIN_LABEL}>
              Kullanıcı adı / Discord ID
            </label>
            <input
              id="badge-target"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              placeholder="@kullaniciadi, Discord ID veya hesap ID"
              autoComplete="off"
              spellCheck={false}
              disabled={pending !== null}
              className={ADMIN_INPUT}
            />
            <p className="text-xs leading-5 text-muted-foreground">
              Kullanıcı adını @ ile ya da @ olmadan yazabilirsin.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="badge-select" className={ADMIN_LABEL}>
              Rozet
            </label>
            <select
              id="badge-select"
              value={badge}
              onChange={(event) => {
                if (isAdminBadge(event.target.value)) setBadge(event.target.value)
              }}
              disabled={pending !== null}
              className={ADMIN_INPUT}
            >
              {ADMIN_BADGES.map((id) => (
                <option key={id} value={id}>
                  {BADGE_META[id].label}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" disabled={pending !== null || target.trim().length === 0} className={ADMIN_PRIMARY}>
            {pending === 'assign' ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <BadgePlus className="size-4" aria-hidden="true" />
            )}
            Rozeti Ata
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
            <h3 className="text-sm font-semibold">Atanmış Rozetler</h3>
            <span className="text-xs text-muted-foreground">Kaldırınca rozet profilden de silinir.</span>
          </div>

          {grants.length === 0 ? (
            <p className={ADMIN_EMPTY}>Henüz atanmış rozet yok. Soldaki formdan ilk rozeti atayabilirsin.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
              {grants.map((grant) => (
                <li key={grant.id} className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/50">
                      <BadgeIcon id={grant.badge} size={26} />
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-medium">
                        {BADGE_META[grant.badge].label}
                        <span className="font-normal text-muted-foreground">{`@${grant.username}`}</span>
                      </span>
                      <span className="break-all font-mono text-[11px] leading-5 text-muted-foreground">
                        {`${formatAdminDate(grant.assignedAt)} · ${grant.accountId}`}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void remove(grant)}
                    disabled={pending !== null}
                    aria-label={`${grant.username} kullanıcısından ${BADGE_META[grant.badge].label} rozetini kaldır`}
                    className={ADMIN_DANGER_BUTTON}
                  >
                    {pending === grant.id ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    )}
                    Kaldır
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
