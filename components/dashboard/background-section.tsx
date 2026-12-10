'use client'

import { useActionState, useState } from 'react'
import { ImageUrlField } from '@/components/dashboard/image-url-field'
import { SaveStatus } from '@/components/forms/form-fields'
import { SubmitButton } from '@/components/forms/submit-button'
import {
  BACKGROUND_PRESETS,
  DEFAULT_BACKGROUND_ID,
  isBackgroundPresetId,
  type BackgroundPresetId,
} from '@/lib/backgrounds'
import { saveBackground } from '@/lib/local-store'
import { INITIAL_SAVE_STATE, type BackgroundKind, type Profile, type SaveState } from '@/lib/types'
import { cn } from '@/lib/utils'

type BackgroundSectionProps = {
  profile: Profile
  onSaved: () => void
}

export function BackgroundSection({ profile, onSaved }: BackgroundSectionProps) {
  const [state, formAction] = useActionState(
    async (_previous: SaveState, formData: FormData): Promise<SaveState> => {
      const result = await saveBackground(profile.id, {
        kind: formData.get('background_kind') === 'image' ? 'image' : 'preset',
        preset: String(formData.get('preset') ?? ''),
        image_url: String(formData.get('image_url') ?? ''),
      })
      if (result.status === 'saved') onSaved()
      return result
    },
    INITIAL_SAVE_STATE,
  )
  const [kind, setKind] = useState<BackgroundKind>(profile.background_kind)
  const [preset, setPreset] = useState<BackgroundPresetId>(
    isBackgroundPresetId(profile.background_value) ? profile.background_value : DEFAULT_BACKGROUND_ID,
  )

  const savedImageUrl = profile.background_kind === 'image' ? profile.background_value : ''

  return (
    <form action={formAction} className="space-y-8">
      <fieldset className="space-y-3">
        <legend className="mb-3 text-sm font-medium">Arka plan türü</legend>
        <div className="flex flex-wrap gap-3">
          {(
            [
              { value: 'preset', label: 'Hazır' },
              { value: 'image', label: 'Görsel' },
            ] as const
          ).map((option) => (
            <label
              key={option.value}
              className={cn(
                'cursor-pointer rounded-xl border px-4 py-2.5 text-sm transition',
                kind === option.value
                  ? 'border-ring bg-secondary text-foreground'
                  : 'border-border text-muted-foreground hover:text-foreground',
              )}
            >
              <input
                type="radio"
                name="background_kind"
                value={option.value}
                checked={kind === option.value}
                onChange={() => setKind(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      {kind === 'preset' && (
        <fieldset className="space-y-3">
          <legend className="mb-3 text-sm font-medium">Düz renk ve gradyan hazırları</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {BACKGROUND_PRESETS.map((item) => (
              <label
                key={item.id}
                className={cn(
                  'flex cursor-pointer flex-col gap-2 rounded-xl border p-2 transition',
                  preset === item.id ? 'border-ring ring-1 ring-ring' : 'border-border hover:border-ring/60',
                )}
              >
                <input
                  type="radio"
                  name="preset"
                  value={item.id}
                  checked={preset === item.id}
                  onChange={() => setPreset(item.id)}
                  className="sr-only"
                />
                <span className="h-16 rounded-lg border border-border" style={{ background: item.css }} aria-hidden="true" />
                <span className="text-xs text-muted-foreground">{item.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {kind === 'image' && (
        <ImageUrlField
          name="image_url"
          label="Arka plan görseli"
          hint="Geniş görseller en iyi sonucu verir. PNG, JPG veya WEBP, en fazla 400 KB; ya da bir https görsel bağlantısı. Hareketli GIF ve video (.mp4 / .webm bağlantısı) Feroxy üyelerine özeldir."
          defaultValue={savedImageUrl}
          error={state.fieldErrors?.image_url}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        <div className="min-w-0 flex-1">
          <SaveStatus state={state} />
        </div>
        <SubmitButton pendingLabel="Kaydediliyor" className="ml-auto">
          Arka planı kaydet
        </SubmitButton>
      </div>
    </form>
  )
}
