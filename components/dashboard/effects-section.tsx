'use client'

import { useState } from 'react'
import { Lock } from 'lucide-react'
import { ProfileEffect } from '@/components/profile/profile-effect'
import { runEconomyAction } from '@/lib/economy-client'
import { PROFILE_EFFECTS, type ProfileEffectId } from '@/lib/effects'
import type { Profile, WalletSnapshot } from '@/lib/types'
import { cn } from '@/lib/utils'

type EffectsSectionProps = {
  wallet: WalletSnapshot
  profile: Profile
  onChanged: () => void
}

const FREE_EFFECTS = PROFILE_EFFECTS.filter((effect) => !effect.premium)
const FEROXY_EFFECTS = PROFILE_EFFECTS.filter((effect) => effect.premium)

const OPTION_BUTTON_CLASS =
  'inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50'

export function EffectsSection({ wallet, profile, onChanged }: EffectsSectionProps) {
  const [pendingValue, setPendingValue] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const selected = profile.effect ?? null
  const feroxyActive = wallet.feroxy.active

  async function chooseEffect(value: ProfileEffectId | null) {
    setPendingValue(value ?? 'none')
    setFeedback(null)
    const result = await runEconomyAction('effect', { effect: value })
    setPendingValue(null)
    setFeedback(result.message)
    if (result.ok) onChanged()
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          Pick an effect for your public profile. Free effects are open to everyone; Feroxy effects need an active
          Feroxy membership.
        </p>
        <button
          type="button"
          aria-pressed={selected === null}
          disabled={selected === null || pendingValue !== null}
          onClick={() => void chooseEffect(null)}
          className={cn(
            OPTION_BUTTON_CLASS,
            'w-fit border border-border text-foreground hover:bg-secondary',
          )}
        >
          {selected === null ? 'No effect (selected)' : 'Remove effect'}
        </button>
      </div>

      <EffectGroup title="Free effects" description="Available to every account.">
        {FREE_EFFECTS.map((effect) => (
          <EffectCard
            key={effect.id}
            id={effect.id}
            label={effect.label}
            isSelected={selected === effect.id}
            locked={false}
            isPending={pendingValue !== null}
            onChoose={chooseEffect}
          />
        ))}
      </EffectGroup>

      <EffectGroup
        title="Feroxy effects"
        description={feroxyActive ? 'Unlocked with your Feroxy membership.' : 'Requires an active Feroxy membership.'}
      >
        {FEROXY_EFFECTS.map((effect) => (
          <EffectCard
            key={effect.id}
            id={effect.id}
            label={effect.label}
            isSelected={selected === effect.id}
            locked={!feroxyActive}
            isPending={pendingValue !== null}
            onChoose={chooseEffect}
          />
        ))}
      </EffectGroup>

      {feedback && (
        <p role="status" className="text-sm text-muted-foreground">
          {feedback}
        </p>
      )}
    </div>
  )
}

type EffectGroupProps = {
  title: string
  description: string
  children: React.ReactNode
}

function EffectGroup({ title, description, children }: EffectGroupProps) {
  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</ul>
    </section>
  )
}

type EffectCardProps = {
  id: ProfileEffectId
  label: string
  isSelected: boolean
  locked: boolean
  isPending: boolean
  onChoose: (value: ProfileEffectId) => void
}

function EffectCard({ id, label, isSelected, locked, isPending, onChoose }: EffectCardProps) {
  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-2xl border p-3',
        isSelected ? 'border-primary' : 'border-border',
      )}
    >
      <div className="relative h-28 overflow-hidden rounded-xl bg-secondary">
        <ProfileEffect effect={id} />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        {locked && <Lock className="h-4 w-4 text-muted-foreground" aria-label="Feroxy only" />}
      </div>
      <button
        type="button"
        aria-pressed={isSelected}
        disabled={locked || isSelected || isPending}
        onClick={() => onChoose(id)}
        className={cn(
          OPTION_BUTTON_CLASS,
          isSelected ? 'bg-secondary text-foreground' : 'bg-primary text-primary-foreground hover:opacity-90',
        )}
      >
        {isSelected ? 'Selected' : locked ? 'Feroxy required' : 'Use effect'}
      </button>
    </li>
  )
}
