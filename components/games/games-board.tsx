'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Coins, Dices, Loader2 } from 'lucide-react'
import { SpinWheel } from '@/components/games/Spin-wheel'
import { BlackjackGame } from '@/components/games/Blackjack'
import { FtcMarket } from '@/components/economy/ftc-market'
import { CoinFlip } from '@/components/games/coin-flip'
import { SlotMachine } from '@/components/games/slot-machine'
import { Spinner } from '@/components/ui/spinner'
import { fetchWallet } from '@/lib/economy-client'
import { playGame, type GameResult } from '@/lib/feroxy-client'
import { cn } from '@/lib/utils'

const MIN_BET = 10
const MAX_BET = 100_000_000
const SYMBOLS = ['🍒', '🍋', '🔔', '⭐', '7️⃣']

type GameId = 'slot' | 'coinflip' | 'blackjack' | 'wheel' | 'ftc'

function randomSymbol(): string {
  return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]
}

export function GamesBoard() {
  const { data: wallet, mutate } = useSWR('wallet', fetchWallet, { revalidateOnFocus: false })
  const [game, setGame] = useState<GameId>('slot')
  const [bet, setBet] = useState('100')
  const coins = wallet?.coins ?? 0
  const betValue = Number(bet)
  const betValid = Number.isInteger(betValue) && betValue >= MIN_BET && betValue <= MAX_BET && betValue <= coins

  function setBetClamped(value: number) {
    setBet(String(Math.max(MIN_BET, Math.min(MAX_BET, Math.floor(value)))))
  }

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="inline-flex items-center gap-3 text-2xl font-semibold tracking-tight">
          <Dices className="h-6 w-6" aria-hidden="true" />
          Oyunlar
        </h1>
        <p className="text-sm text-muted-foreground">
          Play Slots, Coin Flip, or Blackjack with your site Coins, or spin the free Daily Wheel once every 24 hours.
        </p>
      </header>

      {wallet === undefined ? (
        <Spinner className="py-10" />
      ) : wallet === null ? (
        <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          To play,{' '}
          <Link href="/login" className="underline underline-offset-2 hover:text-foreground">
            log in
          </Link>
          .
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4">
            <span className="inline-flex items-center gap-2 text-sm font-semibold tabular-nums">
              <Coins className="h-4 w-4 text-primary" aria-hidden="true" />
              {`${coins.toLocaleString('tr-TR')} Jeton`}
            </span>
            <div role="tablist" aria-label="Choose a game" className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'slot', label: 'Slot Makinesi' },
                  { id: 'coinflip', label: 'Coin Flip' },
                  { id: 'blackjack', label: 'Blackjack (21)' },
                  { id: 'wheel', label: 'Daily Wheel' },
                  { id: 'ftc', label: 'FTC (FeroxaCoin)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  role="tab"
                  type="button"
                  aria-selected={game === item.id}
                  onClick={() => setGame(item.id)}
                  className={cn(
                    'rounded-xl px-4 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-ring',
                    game === item.id ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {game !== 'wheel' && game !== 'ftc' && (
            <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
              <label htmlFor="bet" className="text-sm font-medium">
                Bahis (Jeton)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="bet"
                  type="number"
                  inputMode="numeric"
                  min={MIN_BET}
                  max={MAX_BET}
                  value={bet}
                  onChange={(event) => setBet(event.target.value)}
                  className="w-40 rounded-xl border border-border bg-background px-3 py-2.5 text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-ring"
                />
                {[
                  { label: 'Min', action: () => setBetClamped(MIN_BET) },
                  { label: '½', action: () => setBetClamped(betValue / 2) },
                  { label: '2×', action: () => setBetClamped(betValue * 2) },
                  { label: 'Maks', action: () => setBetClamped(Math.min(coins, MAX_BET)) },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={chip.action}
                    className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
              {!betValid && bet !== '' && (
                <p className="text-xs text-muted-foreground">
                  {betValue > coins
                    ? 'Yeterli Jetonun yok.'
                    : `Bet must be a whole number between ${MIN_BET.toLocaleString('en-US')} and ${MAX_BET.toLocaleString('en-US')}.`}
                </p>
              )}
            </div>
          )}

          {game === 'slot' && <SlotMachine bet={betValue} canPlay={betValid} onDone={() => void mutate()} />}
          {game === 'coinflip' && <CoinFlip bet={betValue} canPlay={betValid} onDone={() => void mutate()} />}
          {game === 'blackjack' && (
            <BlackjackGame
              bet={betValue}
              canPlay={betValid}
              onBalanceChange={(fark) => {
                void mutate({ ...wallet, coins: Math.max(0, coins + fark) }, false)
              }}
            />
          )}
          {game === 'ftc' && <FtcMarket onTraded={() => void mutate()} />}
          {game === 'wheel' && (
            <SpinWheel
              onWinCoins={(eklenecek) => {
                void mutate({ ...wallet, coins: coins + eklenecek }, false)
              }}
            />
          )}
        </>
      )}
    </>
  )
}
