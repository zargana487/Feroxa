'use client'

import { useActionState, useState } from 'react'
import { ImageUrlField } from '@/components/dashboard/image-url-field'
import { SaveStatus, TextAreaField, TextField } from '@/components/forms/form-fields'
import { SubmitButton } from '@/components/forms/submit-button'
import { saveProfileDetails } from '@/lib/local-store'
import { INITIAL_SAVE_STATE, type Profile, type SaveState } from '@/lib/types'
import {
  BIO_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  LOCATION_MAX_LENGTH,
  OVERLAY_TEXT_MAX_LENGTH,
} from '@/lib/validation'

type ProfileSectionProps = {
  profile: Profile
  onSaved: () => void
}

export function ProfileSection({ profile, onSaved }: ProfileSectionProps) {
  const [state, formAction] = useActionState(
    async (_previous: SaveState, formData: FormData): Promise<SaveState> => {
      const result = await saveProfileDetails(profile.id, {
        avatar_url: String(formData.get('avatar_url') ?? ''),
        display_name: String(formData.get('display_name') ?? ''),
        location: String(formData.get('location') ?? ''),
        bio: String(formData.get('bio') ?? ''),
        overlay_text: String(formData.get('overlay_text') ?? ''),
      })
      if (result.status === 'saved') onSaved()
      return result
    },
    INITIAL_SAVE_STATE,
  )
  const [bio, setBio] = useState(profile.bio)

  return (
    <form action={formAction} className="space-y-6">
      <ImageUrlField
        name="avatar_url"
        label="Avatar"
        hint="PNG, JPG, WEBP veya GIF, en fazla 400 KB. Ya da bir https görsel bağlantısı yapıştır."
        defaultValue={profile.avatar_url ?? ''}
        error={state.fieldErrors?.avatar_url}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="display_name"
          label="Görünen ad"
          defaultValue={profile.display_name}
          maxLength={DISPLAY_NAME_MAX_LENGTH}
          error={state.fieldErrors?.display_name}
        />
        <TextField
          name="location"
          label="Konum veya durum"
          defaultValue={profile.location}
          maxLength={LOCATION_MAX_LENGTH}
          placeholder="İstanbul, iş birliğine açık"
          error={state.fieldErrors?.location}
        />
      </div>

      <TextAreaField
        name="bio"
        label="Biyografi"
        rows={4}
        maxLength={BIO_MAX_LENGTH}
        value={bio}
        onChange={(event) => setBio(event.target.value)}
        hint={`${bio.length}/${BIO_MAX_LENGTH} karakter`}
        error={state.fieldErrors?.bio}
      />

      <TextField
        name="overlay_text"
        label="Giriş ekranı yazısı"
        defaultValue={profile.overlay_text}
        maxLength={OVERLAY_TEXT_MAX_LENGTH}
        hint="Ziyaretçiler sayfana girmeden önce gösterilir."
        error={state.fieldErrors?.overlay_text}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        <div className="min-w-0 flex-1">
          <SaveStatus state={state} />
        </div>
        <SubmitButton pendingLabel="Kaydediliyor" className="ml-auto">
          Profili kaydet
        </SubmitButton>
      </div>
    </form>
  )
}
