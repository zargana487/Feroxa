'use client'

import { useActionState, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { SocialIcon } from '@/components/social-icon'
import { SaveStatus, inputClass } from '@/components/forms/form-fields'
import { SubmitButton } from '@/components/forms/submit-button'
import { saveSocialLinks } from '@/lib/local-store'
import { SOCIAL_PLATFORMS, getSocialPlatform, type SocialPlatformId } from '@/lib/social-platforms'
import { INITIAL_SAVE_STATE, type SaveState, type SocialLink } from '@/lib/types'

type SocialsSectionProps = {
  profileId: string
  links: SocialLink[]
  onSaved: () => void
}

export function SocialsSection({ profileId, links, onSaved }: SocialsSectionProps) {
  const [rows, setRows] = useState<SocialLink[]>(links)
  const [platformToAdd, setPlatformToAdd] = useState<SocialPlatformId | ''>('')
  const [state, formAction] = useActionState(
    async (_previous: SaveState, formData: FormData): Promise<SaveState> => {
      const result = await saveSocialLinks(
        profileId,
        rows.map((row) => ({
          platform: row.platform,
          url: String(formData.get(`social_${row.platform}`) ?? ''),
        })),
      )
      if (result.status === 'saved') onSaved()
      return result
    },
    INITIAL_SAVE_STATE,
  )

  const availablePlatforms = SOCIAL_PLATFORMS.filter(
    (platform) => !rows.some((row) => row.platform === platform.id),
  )

  function addRow() {
    if (!platformToAdd) return
    setRows((current) => [...current, { platform: platformToAdd, url: '' }])
    setPlatformToAdd('')
  }

  function updateRowUrl(platform: SocialPlatformId, url: string) {
    setRows((current) => current.map((row) => (row.platform === platform ? { ...row, url } : row)))
  }

  function removeRow(platform: SocialPlatformId) {
    setRows((current) => current.filter((row) => row.platform !== platform))
  }

  return (
    <form action={formAction} className="space-y-6">
      {rows.length === 0 && (
        <p className="text-sm text-muted-foreground">Henüz bağlantı yok. Aşağıdan bir tane ekle.</p>
      )}

      <ul className="space-y-4">
        {rows.map((row) => {
          const platform = getSocialPlatform(row.platform)
          if (!platform) return null
          const fieldKey = `social_${platform.id}`
          const fieldError = state.fieldErrors?.[fieldKey]

          return (
            <li key={row.platform} className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-foreground">
                <SocialIcon platformId={row.platform} className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <label htmlFor={fieldKey} className="block text-xs font-medium text-muted-foreground">
                  {platform.label}
                </label>
                <input
                  id={fieldKey}
                  name={fieldKey}
                  type={platform.id === 'jubbio' ? 'text' : 'url'}
                  value={row.url}
                  onChange={(event) => updateRowUrl(row.platform, event.target.value)}
                  placeholder={
                    platform.id === 'jubbio'
                      ? 'kullaniciadi veya https://jubbio.net/kullaniciadi'
                      : `https://${platform.domains[0]}/yourname`
                  }
                  aria-invalid={fieldError ? true : undefined}
                  aria-describedby={fieldError ? `${fieldKey}-error` : undefined}
                  className={inputClass}
                />
                {fieldError && (
                  <p id={`${fieldKey}-error`} className="text-xs leading-5 text-destructive">
                    {fieldError}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeRow(row.platform)}
                aria-label={`${platform.label} bağlantısını kaldır`}
                className="mt-6 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ul>

      {availablePlatforms.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <label htmlFor="add-social-platform" className="sr-only">
            Eklenecek platformu seç
          </label>
          <select
            id="add-social-platform"
            value={platformToAdd}
            onChange={(event) => setPlatformToAdd(event.target.value as SocialPlatformId | '')}
            className={`${inputClass} sm:max-w-xs`}
          >
            <option value="">Platform seç</option>
            {availablePlatforms.map((platform) => (
              <option key={platform.id} value={platform.id}>
                {platform.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={addRow}
            disabled={!platformToAdd}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium text-foreground transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Bağlantı ekle
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        <div className="min-w-0 flex-1">
          <SaveStatus state={state} />
        </div>
        <SubmitButton pendingLabel="Kaydediliyor" className="ml-auto">
          Bağlantıları kaydet
        </SubmitButton>
      </div>
    </form>
  )
}
