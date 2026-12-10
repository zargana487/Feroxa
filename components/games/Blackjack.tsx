'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'

type Card = { suit: string; value: string; score: number }
const SUITS = ['♠️', '♥️', '♦️', '♣️']
const VALUES = [
  { value: 'A', score: 11 }, { value: '2', score: 2 }, { value: '3', score: 3 },
  { value: '4', score: 4 }, { value: '5', score: 5 }, { value: '6', score: 6 },
  { value: '7', score: 7 }, { value: '8', score: 8 }, { value: '9', score: 9 },
  { value: '10', score: 10 }, { value: 'J', score: 10 }, { value: 'Q', score: 10 }, { value: 'K', score: 10 },
]

function drawCard(): Card {
  const suit = SUITS[Math.floor(Math.random() * SUITS.length)]
  const item = VALUES[Math.floor(Math.random() * VALUES.length)]
  return { suit, value: item.value, score: item.score }
}

function calcScore(hand: Card[]): number {
  let total = hand.reduce((acc, c) => acc + c.score, 0)
  let aces = hand.filter((c) => c.value === 'A').length
  while (total > 21 && aces > 0) {
    total -= 10
    aces -= 1
  }
  return total
}

export function BlackjackGame({ bet, canPlay, onBalanceChange }: { bet: number; canPlay: boolean; onBalanceChange: (delta: number) => void }) {
  const [playerHand, setPlayerHand] = useState<Card[]>([])
  const [dealerHand, setDealerHand] = useState<Card[]>([])
  const [playing, setPlaying] = useState(false)
  const [activeBet, setActiveBet] = useState(0)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [wonState, setWonState] = useState<'win' | 'lose' | 'push' | null>(null)

  function startGame() {
    if (!canPlay || playing) return
    const pHand = [drawCard(), drawCard()]
    const dHand = [drawCard()]
    setActiveBet(bet)
    onBalanceChange(-bet)
    setPlayerHand(pHand)
    setDealerHand(dHand)
    setStatusMsg(null)
    setWonState(null)

    if (calcScore(pHand) === 21) {
      const kazanc = Math.floor(bet * 2.5)
      onBalanceChange(kazanc)
      setStatusMsg(`BLACKJACK! 2.5x kazandın · +${(kazanc - bet).toLocaleString('tr-TR')} Jeton`)
      setWonState('win')
      setPlaying(false)
    } else {
      setPlaying(true)
    }
  }

  function hit() {
    if (!playing) return
    const nextHand = [...playerHand, drawCard()]
    setPlayerHand(nextHand)
    const score = calcScore(nextHand)
    if (score > 21) {
      setPlaying(false)
      setWonState('lose')
      setStatusMsg(`21'i geçtin (${score})! Kaybettin · -${activeBet.toLocaleString('tr-TR')} Jeton`)
    }
  }

  function stand() {
    if (!playing) return
    setPlaying(false)
    const dHand = [...dealerHand]
    while (calcScore(dHand) < 17) dHand.push(drawCard())
    setDealerHand(dHand)

    const pScore = calcScore(playerHand)
    const dScore = calcScore(dHand)

    if (dScore > 21 || pScore > dScore) {
      onBalanceChange(activeBet * 2)
      setWonState('win')
      setStatusMsg(`Kazandın! (${pScore} - ${dScore}) · +${activeBet.toLocaleString('tr-TR')} Jeton`)
    } else if (pScore === dScore) {
      onBalanceChange(activeBet)
      setWonState('push')
      setStatusMsg(`Berabere (${pScore} - ${dScore})! Bahsin iade edildi.`)
    } else {
      setWonState('lose')
      setStatusMsg(`Kasa Kazandı (${dScore} - ${pScore}) · -${activeBet.toLocaleString('tr-TR')} Jeton`)
    }
  }

  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-8">
      <div>
        <h2 className="text-lg font-semibold">Feroxa Blackjack (21)</h2>
        <p className="text-sm text-muted-foreground">21&apos;i geçmeden kasayı yen! Normal kazanç 2x, ilk elde Blackjack 2.5x öder.</p>
      </div>
      {playerHand.length > 0 && (
        <div className="space-y-4 rounded-2xl border border-emerald-500/20 bg-zinc-950/80 p-5">
          <div>
            <p className="mb-2 text-xs text-zinc-400">Kasa Eli ({calcScore(dealerHand)})</p>
            <div className="flex flex-wrap gap-2">
              {dealerHand.map((c, idx) => (
                <div key={idx} className="flex h-20 w-14 flex-col items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 font-bold text-white">
                  <span>{c.value}</span><span>{c.suit}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="border-t border-zinc-800 pt-3">
            <p className="mb-2 text-xs text-zinc-400">Senin Elin ({calcScore(playerHand)})</p>
            <div className="flex flex-wrap gap-2">
              {playerHand.map((c, idx) => (
                <div key={idx} className="flex h-20 w-14 flex-col items-center justify-center rounded-xl border border-amber-500/40 bg-zinc-900 font-bold text-white">
                  <span>{c.value}</span><span>{c.suit}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {!playing ? (
        <button type="button" onClick={startGame} disabled={!canPlay} className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50">
          Kartları Dağıt · {Number.isFinite(bet) ? bet.toLocaleString('tr-TR') : 0} Jeton
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={hit} className="rounded-xl bg-amber-500 py-3 text-sm font-bold text-black hover:bg-amber-400">Kart Çek</button>
          <button type="button" onClick={stand} className="rounded-xl bg-zinc-700 py-3 text-sm font-bold text-white hover:bg-zinc-600">Dur</button>
        </div>
      )}
      {statusMsg && (
        <p className={cn('rounded-xl border px-4 py-3 text-sm font-medium', wonState === 'win' ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : wonState === 'push' ? 'border-amber-500/40 bg-amber-500/10 text-amber-300' : 'border-red-500/40 bg-red-500/10 text-red-300')}>
          {statusMsg}
        </p>
      )}
    </section>
  )
}
