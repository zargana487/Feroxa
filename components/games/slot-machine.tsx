'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { describeGameOutcome } from '@/lib/game-outcome'
import { playGame } from '@/lib/feroxy-client'
import { cn } from '@/lib/utils'

type SlotMachineProps = {
  bet: number
  canPlay: boolean
  onDone: () => void
}

const IDLE_REELS = ['🍒', '🍋', '🔔']

export function SlotMachine({ bet, canPlay, onDone }: SlotMachineProps) {
  const [reels, setReels] = useState<string[]>(IDLE_REELS)
  const [spinning, setSpinning] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function spin() {
    setSpinning(true)
    setMessage(null)
    const response = await playGame({ game: 'slot', bet })
    setSpinning(false)

    if (!response.ok) {
      setMessage(response.message)
      return
    }
    setReels(response.data.result.reels ?? IDLE_REELS)
    setMessage(describeGameOutcome(response.data.result))
    onDone()
  }

  return (
    <section
      aria-labelledby="slot-title"
      className="flex flex-col items-center gap-6 rounded-2xl border border-border bg-card p-6"
    >
      <h2 id="slot-title" className="text-lg font-semibold">
        Slot Makinesi
      </h2>
      <div role="img" aria-label={`Makine: ${reels.join(', ')}`} className="flex gap-3">
        {reels.map((symbol, index) => (
          <span
            key={index}
            aria-hidden="true"
            className={cn(
              'flex h-20 w-20 items-center justify-center rounded-xl border border-border bg-background text-4xl',
              spinning && 'animate-pulse',
            )}
          >
            {symbol}
          </span>
        ))}
      </div>
      <button
        type="button"
        onClick={() => void spin()}
        disabled={!canPlay || spinning}
        className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {spinning && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {spinning ? 'Spinning...' : 'Spin'}
      </button>
      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {message}
      </p>
    </section>
  )
}
