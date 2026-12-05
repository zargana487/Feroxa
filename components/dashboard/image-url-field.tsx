'use client'

import { useId, useState, type ChangeEvent } from 'react'
import { ImageIcon, LoaderCircle, Upload } from 'lucide-react'
import { FieldMessage, inputClass } from '@/components/forms/form-fields'
import { cn } from '@/lib/utils'

const ACCEPTED_IMAGE_TYPES: readonly string[] = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
const MAX_LOCAL_IMAGE_BYTES = 400 * 1024

type ImageUrlFieldProps = {
  name: string
  label: string
  hint?: string
  defaultValue: string
  error?: string
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export function ImageUrlField({ name, label, hint, defaultValue, error }: ImageUrlFieldProps) {
  const inputId = useId()
  const fileInputId = useId()
  const messageId = `${inputId}-message`
  const [url, setUrl] = useState(defaultValue)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | undefined>()

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setUploadError('Lütfen PNG, JPG, WEBP veya GIF bir görsel seç.')
      return
    }
    if (file.size > MAX_LOCAL_IMAGE_BYTES) {
      setUploadError('Görseller en fazla 400 KB olabilir.')
      return
    }

    setUploading(true)
    setUploadError(undefined)

    try {
      setUrl(await readFileAsDataUrl(file))
    } catch {
      setUploadError('Yükleme başarısız. Tekrar dene veya bir görsel bağlantısı yapıştır.')
    } finally {
      setUploading(false)
    }
  }

  const displayedError = error ?? uploadError

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-secondary text-muted-foreground">
          {url ? (
            <img src={url} alt={`${label} önizlemesi`} className="h-full w-full object-cover" />
          ) : (
            <ImageIcon className="h-5 w-5" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <label htmlFor={inputId} className="block text-sm font-medium text-foreground">
            {label}
          </label>
          <input
            id={inputId}
            name={name}
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://"
            aria-invalid={displayedError ? true : undefined}
            aria-describedby={displayedError || hint ? messageId : undefined}
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label
          htmlFor={fileInputId}
          className={cn(
            'inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-medium text-foreground transition hover:bg-secondary focus-within:ring-2 focus-within:ring-ring/50',
            uploading && 'pointer-events-none opacity-60',
          )}
        >
          {uploading ? (
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {uploading ? 'Yükleniyor' : 'Görsel yükle'}
          <input
            id={fileInputId}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileChange}
            disabled={uploading}
            className="sr-only"
          />
        </label>
      </div>

      <FieldMessage id={messageId} error={displayedError} hint={hint} />
    </div>
  )
}
