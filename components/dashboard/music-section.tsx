'use client'

import { useActionState } from 'react'
import { SaveStatus, TextField } from '@/components/forms/form-fields'
import { SubmitButton } from '@/components/forms/submit-button'
import { saveMusic } from '@/lib/local-store'
import { INITIAL_SAVE_STATE, type Profile, type SaveState } from '@/lib/types'
import { SONG_TITLE_MAX_LENGTH } from '@/lib/validation'

type MusicSectionProps = {
  profile: Profile
  onSaved: () => void
}

export function MusicSection({ profile, onSaved }: MusicSectionProps) {
  const [state, formAction] = useActionState(
    async (_previous: SaveState, formData: FormData): Promise<SaveState> => {
      const result = saveMusic(profile.id, {
        song_url: String(formData.get('song_url') ?? ''),
        song_title: String(formData.get('song_title') ?? ''),
      })
      if (result.status === 'saved') onSaved()
      return result
    },
    INITIAL_SAVE_STATE,
  )

  return (
    <form action={formAction} className="space-y-6">
      <p className="text-sm leading-6 text-muted-foreground text-pretty">
        Tek bir parça ekle. Ziyaretçi sayfana girdiğinde çalmaya başlar. Müziği kaldırmak için bağlantıyı boş bırak.
      </p>
      <TextField
        name="song_url"
        type="url"
        label="Parça bağlantısı (MP3)"
        defaultValue={profile.song_url ?? ''}
        placeholder="https://ornek.com/parca.mp3"
        hint="Doğrudan bir https bağlantısı, .mp3 ile bitmeli"
        error={state.fieldErrors?.song_url}
      />
      <TextField
        name="song_title"
        label="Parça adı"
        defaultValue={profile.song_title ?? ''}
        maxLength={SONG_TITLE_MAX_LENGTH}
        placeholder="Gece Sürüşü, Sanatçı"
        error={state.fieldErrors?.song_title}
      />
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        <div className="min-w-0 flex-1">
          <SaveStatus state={state} />
        </div>
        <SubmitButton pendingLabel="Kaydediliyor" className="ml-auto">
          Müziği kaydet
        </SubmitButton>
      </div>
    </form>
  )
}
