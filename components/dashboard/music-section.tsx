'use client'

import { useActionState, useState, type ChangeEvent } from 'react'
import { Music, Upload, X } from 'lucide-react'
import { SaveStatus, TextField } from '@/components/forms/form-fields'
import { SubmitButton } from '@/components/forms/submit-button'
import { saveMusic } from '@/lib/local-store'
import { INITIAL_SAVE_STATE, type Profile, type SaveState } from '@/lib/types'
import { SONG_TITLE_MAX_LENGTH } from '@/lib/validation'

type MusicSectionProps = {
  profile: Profile
  onSaved: () => void
}

const MAX_MP3_SIZE_MB = 4

export function MusicSection({ profile, onSaved }: MusicSectionProps) {
  const [songDataUrl, setSongDataUrl] = useState<string>(profile.song_url ?? '')
  const [songTitle, setSongTitle] = useState<string>(profile.song_title ?? '')
  const [fileError, setFileError] = useState<string | null>(null)

  function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    setFileError(null)
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > MAX_MP3_SIZE_MB * 1024 * 1024) {
      setFileError(`Dosya boyutu en fazla ${MAX_MP3_SIZE_MB} MB olabilir.`)
      e.target.value = ''
      return
    }

    // Dosya adını otomatik parça adı olarak doldur (eğer boşsa)
    if (!songTitle.trim()) {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, SONG_TITLE_MAX_LENGTH)
      setSongTitle(cleanName)
    }

    // Dosyayı oku ve önizleme + kayıt için Data URL'ye çevir
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSongDataUrl(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  function handleRemoveMusic() {
    setSongDataUrl('')
    setSongTitle('')
    setFileError(null)
  }

  const [state, formAction] = useActionState(
    async (_previous: SaveState, formData: FormData): Promise<SaveState> => {
      const result = saveMusic(profile.id, {
        song_url: songDataUrl,
        song_title: String(formData.get('song_title') ?? songTitle),
      })
      if (result.status === 'saved') onSaved()
      return result
    },
    INITIAL_SAVE_STATE,
  )

  return (
    <form action={formAction} className="space-y-6">
      <p className="text-sm leading-6 text-muted-foreground text-pretty">
        Cihazından bir MP3 dosyası seç. Seçtiğin anda aşağıda önizlemesini dinleyebilir ve kaydederek profiline ekleyebilirsin.
      </p>

      {/* MP3 Dosya Seçme Alanı */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-foreground">
          MP3 Dosyası Seç (Maks. {MAX_MP3_SIZE_MB} MB)
        </label>
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-secondary/30 px-4 py-6 text-center transition hover:bg-secondary/60">
          <Upload className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
          <span className="text-sm font-medium text-foreground">
            {songDataUrl ? 'Farklı bir MP3 dosyası seç' : 'MP3 dosyası yüklemek için dokun'}
          </span>
          <span className="text-xs text-muted-foreground">Sadece .mp3 ses dosyaları desteklenir</span>
          <input
            type="file"
            accept="audio/mpeg,audio/mp3,.mp3"
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
        {(fileError || state.fieldErrors?.song_url) && (
          <p className="text-xs text-destructive">{fileError || state.fieldErrors?.song_url}</p>
        )}
      </div>

      {/* Canlı Ses Önizleme Oynatıcısı */}
      {songDataUrl && (
        <div className="space-y-3 rounded-xl border border-border bg-secondary/40 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Music className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Önizleme Oynatıcı</span>
            </div>
            <button
              type="button"
              onClick={handleRemoveMusic}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
              Müziği Kaldır
            </button>
          </div>
          <audio src={songDataUrl} controls autoPlay className="h-10 w-full" />
        </div>
      )}

      {/* Parça Adı */}
      <TextField
        name="song_title"
        label="Parça adı"
        value={songTitle}
        onChange={(e) => setSongTitle(e.target.value)}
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
