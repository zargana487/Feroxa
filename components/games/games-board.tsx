'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Coins, Dices, Loader2 } from 'lucide-react'
import { SpinWheel } from '@/components/games/spin-wheel'
import { FeroxaCoinMarket } from '@/components/FeroxaCoinMarket'
import { fetchWallet } from '@/lib/economy-client'
import { playGame, type GameResult } from '@/lib/feroxy-client'
import { cn } from '@/lib/utils'

const MIN_BET = 10
const MAX_BET = 1_000_000
const SYMBOLS = ['🍒', '🍋', '🔔', '⭐', '7️⃣']

type GameId = 'slot' | 'coinflip' | 'wheel' | 'fc'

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
          Site Jetonunla oyna, FeroxaCoin al-sat yap veya 24 saatte bir ücretsiz Günlük Çarkı çevir.
        </p>
      </header>

      {wallet === null ? (
        <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          Oynamak için{' '}
          <Link href="/login" className="underline underline-offset-2 hover:text-foreground">
            giriş yap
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
            <div role="tablist" aria-label="Oyun seç" className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'slot', label: 'Slot Makinesi' },
                  { id: 'coinflip', label: 'Yazı / Tura' },
                  { id: 'wheel', label: 'Günlük Çark' },
                  { id: 'fc', label: 'FeroxaCoin (FC)' },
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

          {game !== 'wheel' && game !== 'fc' && (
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
                    : `Bahis ${MIN_BET.toLocaleString('tr-TR')} ile ${MAX_BET.toLocaleString('tr-TR')} arasında bir tam sayı olmalı.`}
                </p>
              )}
            </div>
          )}

          {game === 'slot' && <SlotMachine bet={betValue} canPlay={betValid} onDone={() => void mutate()} />}
          {game === 'coinflip' && <CoinFlip bet={betValue} canPlay={betValid} onDone={() => void mutate()} />}
          {game === 'wheel' && <SpinWheel onDone={() => void mutate()} />}
          {game === 'fc' && (
            <FeroxaCoinMarket
              jeton={coins}
              onJetonGuncelle={(yeniJeton) => {
                void mutate({ ...wallet, coins: yeniJeton }, false)
              }}
            />
          )}
        </>
      )}
    </>
  )
}

type GameProps = { bet: number; canPlay: boolean; onDone: () => void }

function ResultBanner({ result, error }: { result: GameResult | null; error: string | null }) {
  if (error) {
    return (
      <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
        {error}
      </p>
    )
  }
  if (!result) return null
  return (
    <p
      role="status"
      className={cn(
        'rounded-xl border px-4 py-3 text-sm font-medium tabular-nums',
        result.won ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-border bg-secondary text-muted-foreground',
      )}
    >
      {result.won
        ? `Kazandın! ${result.multiplier}x · +${result.net.toLocaleString('tr-TR')} Jeton (toplam ${result.payout.toLocaleString('tr-TR')})`
        : `Kaybettin · -${result.bet.toLocaleString('tr-TR')} Jeton`}
    </p>
  )
}

function SlotMachine({ bet, canPlay, onDone }: GameProps) {
  const [reels, setReels] = useState<string[]>(['7️⃣', '7️⃣', '7️⃣'])
  const [spinning, setSpinning] = useState<boolean[]>([false, false, false])
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<GameResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const timers = useRef<number[]>([])

  useEffect(() => {
    const active = timers.current
    return () => active.forEach((timer) => window.clearInterval(timer))
  }, [])

  async function spin() {
    setBusy(true)
    setError(null)
    setResult(null)
    setSpinning([true, true, true])

    const intervals = [0, 1, 2].map((index) =>
      window.setInterval(() => {
        setReels((current) => current.map((symbol, position) => (position === index ? randomSymbol() : symbol)))
      }, 70),
    )
    timers.current = intervals

    const [response] = await Promise.all([playGame({ game: 'slot', bet }), new Promise((resolve) => window.setTimeout(resolve, 1000))])

    if (!response.ok) {
      intervals.forEach((timer) => window.clearInterval(timer))
      setSpinning([false, false, false])
      setError(response.message)
      setBusy(false)
      return
    }

    const final = response.data.result
    // Makaralar soldan sağa sırayla durur.
    for (let index = 0; index < 3; index += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 450))
      window.clearInterval(intervals[index])
      setReels((current) => current.map((symbol, position) => (position === index ? (final.reels?.[index] ?? symbol) : symbol)))
      setSpinning((current) => current.map((value, position) => (position === index ? false : value)))
    }
    setResult(final)
    setBusy(false)
    onDone()
  }

  return (
    <section aria-labelledby="slot-title" className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-8">
      <div>
        <h2 id="slot-title" className="text-lg font-semibold">
          Feroxa Slot Makinesi
        </h2>
        <p className="text-sm text-muted-foreground">
          Ödemeler: iki aynı sembol 1.5x · üç aynı sembol 3x · üç 7️⃣ jackpot 10x.
        </p>
      </div>

      <div
        className="flex items-center justify-center gap-3 rounded-2xl border border-fuchsia-500/30 bg-gradient-to-b from-zinc-900 to-black p-5 shadow-[inset_0_0_40px_rgb(0_0_0/0.8)]"
        aria-live="polite"
        aria-label={`Makaralar: ${reels.join(' ')}`}
      >
        {reels.map((symbol, index) => (
          <span
            key={index}
            className={cn(
              'flex h-24 w-20 items-center justify-center rounded-xl border border-border bg-background text-5xl transition-transform sm:h-28 sm:w-24 sm:text-6xl',
              spinning[index] && 'scale-95 blur-[1px]',
              result?.multiplier === 10 && 'border-amber-400 shadow-[0_0_24px_rgb(251_191_36/0.7)]',
            )}
          >
            {symbol}
          </span>
        ))}
      </div>

      <button
        type="button"
        onClick={() => void spin()}
        disabled={!canPlay || busy}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-amber-400 px-5 py-3 text-sm font-bold text-black transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {busy ? 'Dönüyor…' : `Çevir · ${Number.isFinite(bet) ? bet.toLocaleString('tr-TR') : 0} Jeton`}
      </button>
      <ResultBanner result={result} error={error} />
    </section>
  )
}

function CoinFlip({ bet, canPlay, onDone }: GameProps) {
  const [side, setSide] = useState<'yazi' | 'tura'>('yazi')
  const [rotation, setRotation] = useState(0)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<GameResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function flip() {
    setBusy(true)
    setError(null)
    setResult(null)
    const response = await playGame({ game: 'coinflip', bet, side })
    if (!response.ok) {
      setError(response.message)
      setBusy(false)
      return
    }
    const final = response.data.result
    // Yazı = 0°, Tura = 180°. En az 3 tam tur atar.
    const targetFace = final.outcome === 'tura' ? 180 : 0
    const current = ((rotation % 360) + 360) % 360
    const delta = 1080 + ((targetFace - current + 360) % 360)
    setRotation(rotation + delta)
    await new Promise((resolve) => window.setTimeout(resolve, 1500))
    setResult(final)
    setBusy(false)
    onDone()
  }

  const face =
    'absolute inset-0 flex items-center justify-center rounded-full border-4 text-lg font-black [backface-visibility:hidden]'

  return (
    <section aria-labelledby="coin-title" className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-8">
      <div>
        <h2 id="coin-title" className="text-lg font-semibold">
          Yazı / Tura
        </h2>
        <p className="text-sm text-muted-foreground">Doğru tahmin edersen bahsin 2x ödenir. Şans tam %50.</p>
      </div>

      <div className="flex justify-center py-4 [perspective:800px]">
        <div
          className="relative h-32 w-32 [transform-style:preserve-3d]"
          style={{ transform: `rotateY(${rotation}deg)`, transition: 'transform 1.5s cubic-bezier(0.2, 0.7, 0.2, 1)' }}
        >
          <div className={cn(face, 'border-amber-300 bg-gradient-to-br from-amber-200 to-amber-500 text-amber-950')}>YAZI</div>
          <div
            className={cn(face, 'border-zinc-200 bg-gradient-to-br from-zinc-100 to-zinc-400 text-zinc-900')}
            style={{ transform: 'rotateY(180deg)' }}
          >
            TURA
          </div>
        </div>
      </div>

      <div role="radiogroup" aria-label="Tahminin" className="grid grid-cols-2 gap-3">
        {(['yazi', 'tura'] as const).map((item) => (
          <button
            key={item}
            type="button"
            role="radio"
            aria-checked={side === item}
            onClick={() => setSide(item)}
            disabled={busy}
            className={cn(
              'rounded-xl border px-4 py-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-ring',
              side === item ? 'border-ring bg-secondary' : 'border-border text-muted-foreground hover:text-foreground',
            )}
          >
            {item === 'yazi' ? 'Yazı' : 'Tura'}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => void flip()}
        disabled={!canPlay || busy}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {busy ? 'Havada…' : `Parayı At · ${Number.isFinite(bet) ? bet.toLocaleString('tr-TR') : 0} Jeton`}
      </button>
      <ResultBanner result={result} error={error} />
    </section>
  )
}
