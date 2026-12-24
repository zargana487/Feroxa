'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { PackageOpen, RefreshCw } from 'lucide-react'
import { fetchStoreCatalog } from '@/lib/admin-client'
import {
  STOCK_STATUS_LABELS,
  formatEurFromTry,
  formatRate,
  formatStorePrice,
  formatTry,
  getEurTryRate,
  type StockStatus,
  type StoreCatalog,
} from '@/lib/store'
import { cn } from '@/lib/utils'

type Currency = 'TRY' | 'EUR'

const STOCK_TONE: Record<StockStatus, string> = {
  in_stock: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
  out_of_stock: 'border-red-400/30 bg-red-400/10 text-red-200',
  preorder: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
}

export function StoreView({ initialCatalog }: { initialCatalog: StoreCatalog }) {
  const { data, error, mutate } = useSWR('store-catalog', fetchStoreCatalog, {
    fallbackData: initialCatalog,
    revalidateOnFocus: false,
  })
  const [currency, setCurrency] = useState<Currency>('TRY')
  const rate = getEurTryRate()
  const products = (data ?? initialCatalog).products

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-6 border-b border-border pb-8 md:flex-row md:items-end md:justify-between">
        <div className="flex max-w-2xl flex-col gap-3">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-secondary/50 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            Feroxa Mağaza
          </span>
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Mağaza</h1>
          <p className="text-sm leading-6 text-muted-foreground text-pretty sm:text-base">
            Ürünler TRY olarak listelenir; EUR karşılığı güncel kur üzerinden yaklaşık olarak gösterilir.
          </p>
        </div>

        <div className="flex flex-col gap-2 md:items-end">
          <div
            role="group"
            aria-label="Para birimi"
            className="inline-flex w-fit rounded-xl border border-border bg-card p-1"
          >
            {(['TRY', 'EUR'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={currency === option}
                onClick={() => setCurrency(option)}
                className={cn(
                  'min-w-16 rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-ring',
                  currency === option
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {option}
              </button>
            ))}
          </div>
          <p className="font-mono text-[11px] text-muted-foreground">{`1 EUR ≈ ${formatRate(rate)} TRY`}</p>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/25 bg-red-500/5 px-4 py-3 text-sm text-red-200"
        >
          <span>Mağaza güncellenemedi; son kaydedilen liste gösteriliyor.</span>
          <button
            type="button"
            onClick={() => void mutate()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/30 px-3 py-1.5 text-xs font-medium text-red-100 transition hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Yenile
          </button>
        </div>
      )}

      {products.length === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl border border-border bg-secondary/60 text-muted-foreground">
            <PackageOpen className="size-5" aria-hidden="true" />
          </span>
          <h2 className="text-base font-semibold">Henüz ürün eklenmedi</h2>
          <p className="max-w-sm text-sm leading-6 text-muted-foreground text-pretty">
            Yönetici panelinden ilk ürünü eklediğinde burada TRY ve EUR fiyatlarıyla görünecek.
          </p>
        </section>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <li key={product.id}>
              <article className="flex h-full flex-col gap-5 rounded-2xl border border-border bg-card p-5 transition hover:border-ring/50">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                    {product.category}
                  </span>
                  <span
                    className={cn(
                      'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium',
                      STOCK_TONE[product.stockStatus],
                    )}
                  >
                    <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                    {STOCK_STATUS_LABELS[product.stockStatus]}
                  </span>
                </div>

                <h2 className="text-lg font-semibold leading-snug tracking-tight text-pretty">{product.title}</h2>

                <div className="mt-auto flex flex-col gap-1 border-t border-border pt-4">
                  <p className="font-mono text-2xl font-semibold tabular-nums tracking-tight">
                    {formatStorePrice(product.priceTry, currency, rate)}
                  </p>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    {currency === 'TRY'
                      ? `≈ ${formatEurFromTry(product.priceTry, rate)}`
                      : `≈ ${formatTry(product.priceTry)}`}
                  </p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
