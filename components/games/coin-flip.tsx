'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { describeGameOutcome } from '@/lib/game-outcome'
import { playGame } from '@/lib/feroxy-client'
import { cn } from '@/lib/utils'

type CoinFlipProps = {
  bet: number
  canPlay: boolean
  onDone: () => void
}

type Side = 'yazi' | 'tura'

const SIDE_OPTIONS: { id: Side; label: string }[] = [
  { id: 'yazi', label: 'Yazı' },
  { id: 'tura', label: 'Tura' },
]

export function CoinFlip({ bet, canPlay, onDone }: CoinFlipProps) {
  const [side, setSide] = useState<Side>('yazi')
  const [outcome, setOutcome] = useState<Side | null>(null)
  const [flipping, setFlipping] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function flip() {
    setFlipping(true)
    setMessage(null)
    const response = await playGame({ game: 'coinflip', bet, side })
    setFlipping(false)

    if (!response.ok) {
      setMessage(response.message)
      return
    }
    setOutcome(response.data.result.outcome ?? null)
    setMessage(describeGameOutcome(response.data.result))
    onDone()
  }

  const outcomeLabel = SIDE_OPTIONS.find((option) => option.id === outcome)?.label

  return (
    <section
      aria-labelledby="coinflip-title"
      className="flex flex-col items-center gap-6 rounded-2xl border border-border bg-card p-6"
    >
      <h2 id="coinflip-title" className="text-lg font-semibold">
        Yazı / Tura
      </h2>
      <div
        role="img"
        aria-label={outcomeLabel ? `Sonuç: ${outcomeLabel}` : 'Henüz atılmadı'}
        className={cn(
          'flex h-28 w-28 items-center justify-center rounded-full border-4 border-primary bg-secondary text-lg font-semibold text-foreground',
          flipping && 'animate-pulse',
        )}
      >
        <span aria-hidden="true">{outcomeLabel ?? '?'}</span>
      </div>
      <div role="group" aria-label="Tahminin" className="grid w-full max-w-xs grid-cols-2 gap-3">
        {SIDE_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={side === option.id}
            onClick={() => setSide(option.id)}
            className={cn(
              'rounded-xl border px-4 py-2.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-ring',
              side === option.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border text-muted-foreground hover:bg-secondary hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => void flip()}
        disabled={!canPlay || flipping}
        className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {flipping && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {flipping ? 'Atılıyor...' : 'Parayı at'}
      </button>
      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {message}
      </p>
    </section>
  )
}
