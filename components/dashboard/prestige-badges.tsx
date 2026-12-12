'use client'

import { useState, useTransition } from 'react'
import { BadgeChips } from '@/components/economy/badge-chips'
import { SaveStatus } from '@/components/forms/form-fields'
import { saveBadgeVisibility } from '@/lib/local-store'
import type { BadgeId, SaveState } from '@/lib/types'

type PrestigeBadgesProps = {
  profileId: string
  badges: BadgeId[]
  hidden: BadgeId[]
  onSaved: () => void
}

export function PrestigeBadges({ profileId, badges, hidden, onSaved }: PrestigeBadgesProps) {
  const [hiddenBadges, setHiddenBadges] = useState<BadgeId[]>(hidden)
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle' })
  const [isSaving, startSaving] = useTransition()

  if (badges.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Badges you earn will appear here. You can choose which ones show next to your username.
      </p>
    )
  }

  function toggle(badge: BadgeId) {
    const next = hiddenBadges.includes(badge)
      ? hiddenBadges.filter((item) => item !== badge)
      : [...hiddenBadges, badge]
    const previous = hiddenBadges
    setHiddenBadges(next)
    startSaving(async () => {
      const result = await saveBadgeVisibility(profileId, next)
      setSaveState(result)
      if (result.status === 'saved') onSaved()
      else setHiddenBadges(previous)
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid gap-3 sm:grid-cols-2">
        {badges.map((badge) => {
          const visible = !hiddenBadges.includes(badge)
          return (
            <li key={badge}>
              <button
                type="button"
                aria-pressed={visible}
                disabled={isSaving}
                onClick={() => toggle(badge)}
                className="flex w-full items-center justify-between gap-4 rounded-xl border border-border px-4 py-3 text-left transition hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
              >
                <BadgeChips badges={[badge]} />
                <span className="shrink-0 text-xs font-medium text-muted-foreground">
                  {visible ? 'Shown' : 'Hidden'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <SaveStatus state={saveState} />
    </div>
  )
}
