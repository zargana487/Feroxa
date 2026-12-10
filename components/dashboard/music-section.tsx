'use client'

import { useActionState, useState, type ChangeEvent } from 'react'
import { Loader2, Music, Upload, X } from 'lucide-react'
import { SaveStatus, TextField } from '@/components/forms/form-fields'
import { SubmitButton } from '@/components/forms/submit-button'
import { saveMusic } from '@/lib/local-store'
import { MAX_MP3_BYTES, isMp3File } from '@/lib/music'
import { uploadMusicFile } from '@/lib/music-client'
import { INITIAL_SAVE_STATE, type Profile, type SaveState } from '@/lib/types'
import { SONG_TITLE_MAX_LENGTH } from '@/lib/validation'

type MusicSectionProps = {
  profile: Profile
  onSaved: () => void
}

const MAX_MP3_SIZE_MB = MAX_MP3_BYTES / (1024 * 1024)
const UPLOADING_MESSAGE = 'Ses dosyası yüklenirken bekle.'

export function MusicSection({ profile, onSaved }: MusicSectionProps) {
  const [songUrl, setSongUrl] = useState<string>(profile.song_url ?? '')
  const [songTitle, setSongTitle] = useState<string>(profile.song_title ?? '')
  const [fileError, setFileError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    setFileError(null)
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!isMp3File(file)) {
      setFileError('Yalnızca .mp3 ses dosyası yükleyebilirsin.')
      return
    }
    if (file.size > MAX_MP3_BYTES) {
      setFileError(`Dosya boyutu en fazla ${MAX_MP3_SIZE_MB} MB olabilir.`)
      return
    }

    setIsUploading(true)
    const result = await uploadMusicFile(file)
    setIsUploading(false)
    if (!result.ok) {
      setFileError(result.message)
      return
    }

    setSongUrl(result.url)
    if (!songTitle.trim()) {
      setSongTitle(file.name.replace(/\.[^/.]+$/, '').slice(0, SONG_TITLE_MAX_LENGTH))
    }
  }

  function handleRemoveMusic() {
    setSongUrl('')
    setSongTitle('')
    setFileError(null)
  }

  const [state, formAction] = useActionState(
    async (_previous: SaveState, formData: FormData): Promise<SaveState> => {
      if (isUploading) return { status: 'error', message: UPLOADING_MESSAGE }
      const result = await saveMusic(profile.id, {
        song_url: songUrl,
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
        Cihazından bir MP3 dosyası seç. Yükleme bitince önizlemesini dinleyebilir, kaydederek profiline ekleyebilirsin.
      </p>

      <div className="space-y-2">
        <span className="block text-sm font-medium text-foreground">
          MP3 Dosyası Seç (Maks. {MAX_MP3_SIZE_MB} MB)
        </span>
        <label
          className={
            isUploading
              ? 'flex cursor-wait flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-secondary/30 px-4 py-6 text-center'
              : 'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-secondary/30 px-4 py-6 text-center transition hover:bg-secondary/60'
          }
        >
          {isUploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden="true" />
          ) : (
            <Upload className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
          )}
          <span className="text-sm font-medium text-foreground">
            {isUploading
              ? 'Yükleniyor...'
              : songUrl
                ? 'Farklı bir MP3 dosyası seç'
                : 'MP3 dosyası yüklemek için dokun'}
          </span>
          <span className="text-xs text-muted-foreground">Sadece .mp3 ses dosyaları desteklenir</span>
          <input
            type="file"
            accept="audio/mpeg,audio/mp3,.mp3"
            onChange={handleFileSelect}
            disabled={isUploading}
            className="sr-only"
          />
        </label>
        {(fileError || state.fieldErrors?.song_url) && (
          <p className="text-xs text-destructive">{fileError || state.fieldErrors?.song_url}</p>
        )}
      </div>

      {songUrl && (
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
          <audio src={songUrl} controls className="h-10 w-full" />
        </div>
      )}

      <TextField
        name="song_title"
        label="Parça adı"
        value={songTitle}
        onChange={(event) => setSongTitle(event.target.value)}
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
