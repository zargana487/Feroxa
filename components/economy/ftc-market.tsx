'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { ArrowDownRight, ArrowUpRight, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'
import {
  FTC_TICK_MS,
  FTC_UNIT,
  costForUnits,
  formatFtc,
  proceedsForUnits,
  type FtcSnapshot,
} from '@/lib/ftc'
import { fetchFtcSnapshot, tradeFtc } from '@/lib/ftc-client'
import { cn } from '@/lib/utils'

const FTC_SWR_KEY = 'ftc-market'
const INVALID_AMOUNT_MESSAGE = 'Geçerli bir miktar gir (en fazla 4 ondalık basamak).'
const SECONDARY_BUTTON_CLASS =
  'shrink-0 rounded-xl border border-border px-3 py-2.5 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring'

type FtcMarketProps = {
  onTraded: () => void
}

type Notice = { tone: 'success' | 'error'; text: string }

function parseUnits(amount: string): number | null {
  const value = Number(amount)
  if (!Number.isFinite(value) || value <= 0) return null
  const units = Math.round(value * FTC_UNIT)
  if (units < 1 || Math.abs(units / FTC_UNIT - value) > 1e-9) return null
  return units
}

function formatJeton(value: number): string {
  return value.toLocaleString('tr-TR')
}

export function FtcMarket({ onTraded }: FtcMarketProps) {
  const {
    data: snapshot,
    error,
    isLoading,
    mutate,
  } = useSWR<FtcSnapshot>(FTC_SWR_KEY, fetchFtcSnapshot, {
    refreshInterval: FTC_TICK_MS,
    revalidateOnFocus: false,
  })
  const [amount, setAmount] = useState('1')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)

  if (isLoading) return <Spinner className="py-10" />
  if (error || !snapshot) {
    return <p className="text-sm text-muted-foreground">Piyasa yüklenemedi. Sayfayı yenile.</p>
  }

  const { price, previousPrice, history, units, coins } = snapshot
  const changePercent = ((price - previousPrice) / previousPrice) * 100
  const rising = price >= previousPrice
  const requestedUnits = parseUnits(amount)
  const buyCost = requestedUnits === null ? 0 : costForUnits(requestedUnits, price)
  const sellProceeds = requestedUnits === null ? 0 : proceedsForUnits(requestedUnits, price)
  const maxBuyUnits = Math.floor((coins * FTC_UNIT) / price)
  const holdingsValue = proceedsForUnits(units, price)
  const historyPrices = history.map((point) => point.price)
  const lowest = Math.min(...historyPrices)
  const highest = Math.max(...historyPrices)
  const priceRange = highest - lowest || 1

  async function trade(action: 'buy' | 'sell') {
    if (requestedUnits === null) {
      setNotice({ tone: 'error', text: INVALID_AMOUNT_MESSAGE })
      return
    }

    setBusy(true)
    setNotice(null)
    try {
      const next = await tradeFtc(action, requestedUnits)
      await mutate(next, { revalidate: false })
      onTraded()
      const label = formatFtc(requestedUnits)
      setNotice({
        tone: 'success',
        text: action === 'buy' ? `${label} FTC alındı.` : `${label} FTC satıldı.`,
      })
    } catch (tradeError) {
      setNotice({
        tone: 'error',
        text: tradeError instanceof Error ? tradeError.message : 'İşlem tamamlanamadı.',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="ftc-title" className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="ftc-title" className="text-lg font-semibold">
              FeroxaCoin (FTC)
            </h2>
            <span className="rounded-md border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
              Nadir
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Sanal borsa. Fiyat her 30 saniyede bir değişir ve alım satımla hareket eder.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 text-right">
          <p className="text-2xl font-semibold tabular-nums">{`${formatJeton(price)} Jeton`}</p>
          <p className="text-xs text-muted-foreground">{'1 FTC karşılığı'}</p>
          <p
            className={cn(
              'inline-flex items-center gap-1 text-xs font-medium',
              rising ? 'text-primary' : 'text-destructive',
            )}
          >
            {rising ? (
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="tabular-nums">{`${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(2)}%`}</span>
          </p>
        </div>
      </header>

      <div className="flex flex-col gap-2 rounded-xl border border-border bg-background p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>Son fiyat hareketleri</span>
          <span className="tabular-nums">{`En düşük ${formatJeton(lowest)} · En yüksek ${formatJeton(highest)}`}</span>
        </div>
        <div
          role="img"
          aria-label={`Son ${history.length} fiyat noktası. Güncel fiyat ${formatJeton(price)} Jeton.`}
          className="flex h-28 items-end gap-1 pt-2"
        >
          {history.map((point, index) => {
            const barHeight = Math.max(12, Math.round(((point.price - lowest) / priceRange) * 100))
            const barRising = index === 0 || point.price >= history[index - 1].price
            return (
              <span
                key={`${point.at}-${index}`}
                aria-hidden="true"
                className={cn('flex-1 rounded-t transition-all duration-500', barRising ? 'bg-primary' : 'bg-destructive')}
                style={{ height: `${barHeight}%` }}
              />
            )
          })}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1 rounded-xl border border-border bg-background p-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
            FTC bakiyen
          </span>
          <span className="text-base font-semibold tabular-nums">{`${formatFtc(units)} FTC`}</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {`Yaklaşık ${formatJeton(holdingsValue)} Jeton değerinde`}
          </span>
        </div>
        <div className="flex flex-col gap-1 rounded-xl border border-border bg-background p-4">
          <span className="text-xs text-muted-foreground">Jeton bakiyen</span>
          <span className="text-base font-semibold tabular-nums">{`${formatJeton(coins)} Jeton`}</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {`Şu anki fiyatla ${formatFtc(maxBuyUnits)} FTC alabilirsin`}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-6">
        <label htmlFor="ftc-amount" className="text-sm font-medium">
          İşlem miktarı (FTC)
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id="ftc-amount"
            type="number"
            inputMode="decimal"
            min="0.0001"
            step="0.0001"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-ring"
          />
          <button
            type="button"
            onClick={() => setAmount(formatFtc(maxBuyUnits))}
            disabled={busy || maxBuyUnits < 1}
            className={SECONDARY_BUTTON_CLASS}
          >
            Maks al
          </button>
          <button
            type="button"
            onClick={() => setAmount(formatFtc(units))}
            disabled={busy || units < 1}
            className={SECONDARY_BUTTON_CLASS}
          >
            Tümünü sat
          </button>
        </div>
        <p className="text-xs text-muted-foreground tabular-nums">
          {requestedUnits === null
            ? INVALID_AMOUNT_MESSAGE
            : `Alış: ${formatJeton(buyCost)} Jeton · Satış: ${formatJeton(sellProceeds)} Jeton`}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => void trade('buy')}
            disabled={busy || requestedUnits === null}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            FTC al
          </button>
          <button
            type="button"
            onClick={() => void trade('sell')}
            disabled={busy || requestedUnits === null}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary py-3 text-sm font-semibold text-foreground transition hover:bg-secondary/80 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
            FTC sat
          </button>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className={cn(
            'rounded-xl border px-4 py-2.5 text-xs font-medium',
            notice.tone === 'success' ? 'border-primary/40 text-foreground' : 'border-destructive/40 text-destructive',
          )}
        >
          {notice.text}
        </p>
      )}
    </section>
  )
}
