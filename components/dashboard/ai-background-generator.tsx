'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { SaveStatus } from '@/components/forms/form-fields'
import { saveBackground } from '@/lib/local-store'
import type { SaveState } from '@/lib/types'

const PROMPT_MAX_LENGTH = 100
const PROMPT_EXAMPLE = 'rainy cyberpunk street, neon lights reflecting on wet asphalt'

type ImageStatus = 'empty' | 'loading' | 'ready' | 'failed'

type AiBackgroundGeneratorProps = {
  profileId: string
  onSaved: () => void
}

export function buildBackgroundImageUrl(prompt: string, seed: number): string {
  const query = new URLSearchParams({ width: '1920', height: '1080', nologo: 'true', seed: String(seed) })
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${query.toString()}`
}

export function AiBackgroundGenerator({ profileId, onSaved }: AiBackgroundGeneratorProps) {
  const [prompt, setPrompt] = useState('')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [imageStatus, setImageStatus] = useState<ImageStatus>('empty')
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle' })
  const [isSaving, startSaving] = useTransition()
  const trimmedPrompt = prompt.trim()

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!trimmedPrompt) return
    setImageUrl(buildBackgroundImageUrl(trimmedPrompt, Math.floor(Math.random() * 1_000_000)))
    setImageStatus('loading')
    setSaveState({ status: 'idle' })
  }

  function applyBackground() {
    if (!imageUrl || imageStatus !== 'ready') return
    startSaving(async () => {
      const result = await saveBackground(profileId, { kind: 'image', preset: '', image_url: imageUrl })
      setSaveState(result)
      if (result.status === 'saved') onSaved()
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={generate} className="flex flex-col gap-3">
        <label htmlFor="ai-background-prompt" className="text-sm font-medium text-foreground">
          Scene description
        </label>
        <textarea
          id="ai-background-prompt"
          value={prompt}
          maxLength={PROMPT_MAX_LENGTH}
          rows={3}
          placeholder={`Describe your dream background... e.g. ${PROMPT_EXAMPLE}`}
          onChange={(event) => setPrompt(event.target.value)}
          className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
        />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs tabular-nums text-muted-foreground">
            {trimmedPrompt.length}/{PROMPT_MAX_LENGTH}
          </span>
          <button
            type="submit"
            disabled={!trimmedPrompt}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary disabled:opacity-50"
          >
            Generate with AI
          </button>
        </div>
      </form>

      <div aria-live="polite" className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-secondary">
        {imageUrl ? (
          <img
            key={imageUrl}
            src={imageUrl}
            alt="Generated background preview"
            onLoad={() => setImageStatus('ready')}
            onError={() => setImageStatus('failed')}
            className="h-full w-full object-cover"
          />
        ) : (
          <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted-foreground">
            Your generated background appears here.
          </p>
        )}
        {imageStatus === 'loading' && (
          <p className="absolute inset-0 flex items-center justify-center bg-background/70 text-sm text-foreground">
            Generating...
          </p>
        )}
        {imageStatus === 'failed' && (
          <p className="absolute inset-0 flex items-center justify-center bg-background/70 p-6 text-center text-sm text-foreground">
            Generation failed. Try a different description.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        <div className="min-w-0 flex-1">
          <SaveStatus state={saveState} />
        </div>
        <button
          type="button"
          onClick={applyBackground}
          disabled={imageStatus !== 'ready' || isSaving}
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
        >
          {isSaving ? 'Saving...' : 'Make profile background'}
        </button>
      </div>
    </div>
  )
}
