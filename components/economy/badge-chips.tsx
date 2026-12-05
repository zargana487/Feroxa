import { BadgeIcon } from '@/components/economy/badge-icon'
import { BADGE_META } from '@/lib/badges'
import type { BadgeId } from '@/lib/types'
import { cn } from '@/lib/utils'

type BadgeChipsProps = {
  badges: BadgeId[]
  className?: string
  // Yalnızca simgeleri göster (profil kartı gibi dar alanlar için).
  iconsOnly?: boolean
}

export function BadgeChips({ badges, className, iconsOnly = false }: BadgeChipsProps) {
  if (badges.length === 0) return null

  return (
    <ul aria-label="Rozetler" className={cn('flex flex-wrap gap-2', className)}>
      {badges.map((badge) => {
        const meta = BADGE_META[badge]
        return (
          <li
            key={badge}
            title={`${meta.label}: ${meta.description}`}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/40 text-xs font-medium text-muted-foreground',
              iconsOnly ? 'p-1' : 'py-0.5 pl-1 pr-2.5',
            )}
          >
            <BadgeIcon id={badge} size={iconsOnly ? 24 : 20} />
            {iconsOnly ? <span className="sr-only">{meta.label}</span> : meta.label}
          </li>
        )
      })}
    </ul>
  )
}
