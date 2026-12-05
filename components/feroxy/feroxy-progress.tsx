import { BadgeIcon } from '@/components/economy/badge-icon'
import { feroxyBadgeId } from '@/lib/badges'
import { FEROXY_TIERS, tierLabel, type FeroxyStatus } from '@/lib/feroxy'

type FeroxyProgressProps = {
  status: FeroxyStatus
}

function formatDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'
}

// Panelde: mevcut rozet, sonraki evrime kalan gün ve ilerleme çubuğu.
export function FeroxyProgress({ status }: FeroxyProgressProps) {
  if (!status.tier) return null
  const percent = Math.round(status.progress * 100)

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-background/40 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <BadgeIcon id={feroxyBadgeId(status.tier)} size={44} />
        <div className="flex min-w-0 flex-col">
          <span className="text-base font-semibold">{tierLabel(status.tier)}</span>
          {status.active ? (
            <span className="text-sm text-muted-foreground">
              {`${status.monthNumber}. ay · ${status.dayNumber}. gün · ${status.daysLeft} gün kaldı`}
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">Rozet elle verildi; üyelik özellikleri kapalı.</span>
          )}
          {status.manualTier && status.active && (
            <span className="text-xs text-amber-300">Rozet kademesi yönetici tarafından ayarlandı.</span>
          )}
        </div>
      </div>

      {status.active && status.nextTier && status.daysToNext !== null && !status.manualTier && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>{`Sonraki evrim: ${tierLabel(status.nextTier)}`}</span>
            <span className="tabular-nums">{`${status.daysToNext} gün kaldı`}</span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label="Sonraki Feroxy rozetine ilerleme"
            className="h-2.5 overflow-hidden rounded-full bg-secondary"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 via-amber-300 to-emerald-300 transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}
      {status.active && !status.nextTier && !status.manualTier && status.tier === 'opal' && (
        <p className="text-sm text-fuchsia-300">En yüksek kademe: Opal. Tebrikler!</p>
      )}

      <p className="text-xs text-muted-foreground">
        {`Başlangıç: ${formatDate(status.startDate)} · Bitiş: ${formatDate(status.until)}`}
      </p>

      <ol className="flex flex-wrap items-center gap-2">
        {FEROXY_TIERS.map((tier) => {
          const reached = status.tier ? FEROXY_TIERS.findIndex((item) => item.id === status.tier) >= FEROXY_TIERS.indexOf(tier) : false
          return (
            <li
              key={tier.id}
              title={`${tier.label} · ${tier.range}`}
              className={reached ? 'opacity-100' : 'opacity-35 grayscale'}
            >
              <BadgeIcon id={feroxyBadgeId(tier.id)} size={28} />
              <span className="sr-only">{tier.label}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
