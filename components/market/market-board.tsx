'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Spinner } from '@/components/ui/spinner'
import { fetchMarketListings, fetchWallet, runEconomyAction } from '@/lib/economy-client'
import type { MarketListing } from '@/lib/types'

export function MarketBoard() {
  const {
    data: listingsData,
    error: listingsError,
    isLoading,
    mutate: refreshListings,
  } = useSWR('market-listings', fetchMarketListings)
  const { data: wallet, mutate: refreshWallet } = useSWR('wallet', fetchWallet)
  const [selected, setSelected] = useState<MarketListing | null>(null)
  const [isBuying, setIsBuying] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  async function confirmPurchase() {
    if (!selected) return
    setIsBuying(true)
    const result = await runEconomyAction('buy', { username: selected.username })
    setIsBuying(false)
    setSelected(null)
    setFeedback(result.message)
    if (result.ok) {
      void refreshListings()
      void refreshWallet()
    }
  }

  const listings = listingsData ?? []

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">İsim Pazarı</h1>
        <p className="text-sm text-muted-foreground">
          Satışa çıkarılmış isimleri Jeton ile satın al. Satın alınan isim hemen İsimlerim listene geçer. Kendi
          isimlerini satmak için Panel &gt; İsimlerim bölümüne git.
        </p>
      </header>

      {feedback && (
        <p role="status" className="text-sm text-muted-foreground">
          {feedback}
        </p>
      )}

      {isLoading && <Spinner className="py-10" />}
      {listingsError && <p className="text-sm text-muted-foreground">İsimler yüklenemedi. Sayfayı yenile.</p>}
      {!isLoading && !listingsError && listings.length === 0 && (
        <p className="text-sm text-muted-foreground">Şu an satışta isim yok.</p>
      )}

      <ul className="flex flex-col gap-3">
        {listings.map((listing) => (
          <li
            key={listing.username}
            className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4"
          >
            <div className="flex min-w-0 flex-col">
              <span className="break-all font-semibold">{`@${listing.username}`}</span>
              <span className="text-sm tabular-nums text-muted-foreground">{`${listing.price.toLocaleString('tr-TR')} Jeton`}</span>
            </div>
            <button
              type="button"
              aria-label={`${listing.username} ismini satın al`}
              onClick={() => setSelected(listing)}
              className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Satın al
            </button>
          </li>
        ))}
      </ul>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="purchase-title"
            className="flex w-full max-w-sm flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-lg"
          >
            <h2 id="purchase-title" className="text-lg font-semibold">
              {`${selected.username} ismini satın al`}
            </h2>
            <p className="text-sm text-muted-foreground">
              {`${selected.price.toLocaleString('tr-TR')} Jeton bakiyenden düşülecek ve isim hemen Panel'indeki İsimlerim listesine eklenecek.`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl border border-border px-4 py-2.5 text-sm text-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => void confirmPurchase()}
                disabled={isBuying}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Satın al
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
