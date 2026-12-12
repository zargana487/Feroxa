'use client'

import { useState, useTransition } from 'react'
import { SaveStatus } from '@/components/forms/form-fields'
import { ProfileEffect } from '@/components/profile/profile-effect'
import { runEconomyAction } from '@/lib/economy-client'
import {
  CUSTOM_DENSITY_RANGE,
  CUSTOM_EFFECT_ID,
  CUSTOM_EFFECT_SHAPES,
  CUSTOM_SPEED_RANGE,
  DEFAULT_CUSTOM_EFFECT,
  type CustomEffect,
} from '@/lib/effects'
import { saveCustomEffect } from '@/lib/local-store'
import type { Profile, SaveState } from '@/lib/types'

const FIELD_LABEL_CLASS = 'text-sm font-medium text-foreground'
const CHOICE_BUTTON_BASE = 'rounded-xl border px-3 py-2 text-sm transition focus-visible:outline-2 focus-visible:outline-ring'
const CHOICE_BUTTON_SELECTED = 'border-ring bg-secondary text-foreground'
const CHOICE_BUTTON_IDLE = 'border-border text-muted-foreground hover:text-foreground'

type CustomEffectBuilderProps = {
  profile: Profile
  onSaved: () => void
}

export function CustomEffectBuilder({ profile, onSaved }: CustomEffectBuilderProps) {
  const [config, setConfig] = useState<CustomEffect>(profile.custom_effect ?? DEFAULT_CUSTOM_EFFECT)
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle' })
  const [isSaving, startSaving] = useTransition()

  function update(patch: Partial<CustomEffect>) {
    setConfig((current) => ({ ...current, ...patch }))
  }

  function applyEffect() {
    startSaving(async () => {
      const saved = await saveCustomEffect(profile.id, config)
      if (saved.status !== 'saved') {
        setSaveState(saved)
        return
      }
      const applied = await runEconomyAction('effect', { effect: CUSTOM_EFFECT_ID })
      setSaveState(
        applied.ok ? { status: 'saved', message: 'Custom effect applied.' } : { status: 'error', message: applied.message },
      )
      if (applied.ok) onSaved()
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="relative h-56 overflow-hidden rounded-2xl border border-border bg-background">
        <ProfileEffect effect={CUSTOM_EFFECT_ID} custom={config} />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="custom-effect-color" className={FIELD_LABEL_CLASS}>
            Particle color
          </label>
          <input
            id="custom-effect-color"
            type="color"
            value={config.color}
            onChange={(event) => update({ color: event.target.value })}
            className="h-10 w-16 cursor-pointer rounded-lg border border-border bg-transparent p-1"
          />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className={FIELD_LABEL_CLASS}>Shape</legend>
          <div className="flex flex-wrap gap-2">
            {CUSTOM_EFFECT_SHAPES.map((shape) => (
              <button
                key={shape.id}
                type="button"
                aria-pressed={config.shape === shape.id}
                onClick={() => update({ shape: shape.id })}
                className={`${CHOICE_BUTTON_BASE} ${config.shape === shape.id ? CHOICE_BUTTON_SELECTED : CHOICE_BUTTON_IDLE}`}
              >
                {shape.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor="custom-effect-speed" className={FIELD_LABEL_CLASS}>
            Speed <span className="tabular-nums text-muted-foreground">{config.speed.toFixed(1)}x</span>
          </label>
          <input
            id="custom-effect-speed"
            type="range"
            min={CUSTOM_SPEED_RANGE.min}
            max={CUSTOM_SPEED_RANGE.max}
            step={CUSTOM_SPEED_RANGE.step}
            value={config.speed}
            onChange={(event) => update({ speed: Number(event.target.value) })}
            className="w-full accent-primary"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="custom-effect-density" className={FIELD_LABEL_CLASS}>
            Density <span className="tabular-nums text-muted-foreground">{config.density}</span>
          </label>
          <input
            id="custom-effect-density"
            type="range"
            min={CUSTOM_DENSITY_RANGE.min}
            max={CUSTOM_DENSITY_RANGE.max}
            step={CUSTOM_DENSITY_RANGE.step}
            value={config.density}
            onChange={(event) => update({ density: Number(event.target.value) })}
            className="w-full accent-primary"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        <div className="min-w-0 flex-1">
          <SaveStatus state={saveState} />
        </div>
        <button
          type="button"
          onClick={applyEffect}
          disabled={isSaving}
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
        >
          {isSaving ? 'Applying...' : 'Apply effect'}
        </button>
      </div>
    </div>
  )
}
