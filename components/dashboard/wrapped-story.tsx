'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import {
  FavoritesSlide,
  IntroSlide,
  SummarySlide,
  TopLinkSlide,
  ViewsSlide,
} from '@/components/dashboard/wrapped-slides'
import { cn } from '@/lib/utils'
import { WRAPPED_YEAR, type WrappedStats } from '@/lib/wrapped'

export type WrappedMode = 'self' | 'sample'

const SLIDE_DURATION_MS = 6000
const TICK_MS = 50
const SLIDES = [IntroSlide, ViewsSlide, TopLinkSlide, FavoritesSlide, SummarySlide]
const LAST_INDEX = SLIDES.length - 1

const MODE_OPTIONS: { id: WrappedMode; label: string }[] = [
  { id: 'self', label: 'Kendi İstatistiklerim' },
  { id: 'sample', label: 'Örnek Popüler Kullanıcı' },
]

const WRAPPED_KEYFRAMES = `
@keyframes wrapped-rise { from { opacity: 0; transform: translateY(16px) scale(0.98); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .wrapped-slide { animation: none !important; } }
`

type WrappedStoryProps = {
  stats: WrappedStats
  mode?: WrappedMode | null
  onModeChange?: (mode: WrappedMode) => void
  onClose: () => void
}

export function WrappedStory({ stats, mode = null, onModeChange, onClose }: WrappedStoryProps) {
  const [index, setIndex] = useState(0)
  const [progress, setProgress] = useState(0)
  const Slide = SLIDES[index]

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowRight') goTo(index + 1)
      if (event.key === 'ArrowLeft') goTo(index - 1)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  })

  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((current) => Math.min(current + TICK_MS / SLIDE_DURATION_MS, 1))
    }, TICK_MS)
    return () => window.clearInterval(timer)
  }, [index])

  useEffect(() => {
    if (progress < 1 || index === LAST_INDEX) return
    setIndex((current) => current + 1)
    setProgress(0)
  }, [progress, index])

  function goTo(nextIndex: number) {
    setIndex(Math.min(Math.max(nextIndex, 0), LAST_INDEX))
    setProgress(0)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Feroxabot ${WRAPPED_YEAR} Sarılmış`}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-background text-foreground"
    >
      <style>{WRAPPED_KEYFRAMES}</style>

      <div className="flex flex-col gap-4 px-4 pt-4 sm:px-8">
        <div className="flex gap-1.5" aria-hidden="true">
          {SLIDES.map((_, slideIndex) => {
            const fill = slideIndex < index ? 1 : slideIndex === index ? progress : 0
            return (
              <div key={slideIndex} className="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full origin-left rounded-full bg-primary transition-transform duration-75 ease-linear"
                  style={{ transform: `scaleX(${fill})` }}
                />
              </div>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {mode !== null && onModeChange && (
            <div role="group" aria-label="Önizleme verisi" className="flex flex-wrap gap-2">
              {MODE_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={mode === option.id}
                  onClick={() => onModeChange(option.id)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    mode === option.id
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border text-muted-foreground hover:text-foreground',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Sarılmış'ı kapat"
            className="ml-auto flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-6 py-4">
        <button
          type="button"
          tabIndex={-1}
          aria-label="Önceki kart"
          onClick={() => goTo(index - 1)}
          className="absolute inset-y-0 left-0 z-0 w-1/2 cursor-pointer"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Sonraki kart"
          onClick={() => goTo(index + 1)}
          className="absolute inset-y-0 right-0 z-0 w-1/2 cursor-pointer"
        />
        <div key={index} className="wrapped-slide pointer-events-none relative z-10 flex w-full max-w-md justify-center" style={{ animation: 'wrapped-rise 500ms ease-out both' }}>
          <Slide stats={stats} />
        </div>
      </div>

      <p className="pb-4 text-center text-xs text-muted-foreground">
        Kartlar otomatik ilerler. Yan taraflara dokunun veya ok tuşlarını kullanın.
      </p>
    </div>
  )
}
