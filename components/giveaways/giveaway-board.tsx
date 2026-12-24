'use client'

import useSWR from 'swr'
import { Gift, RefreshCw, Trophy } from 'lucide-react'
import { formatAdminDate } from '@/lib/admin'
import { fetchStoreCatalog } from '@/lib/admin-client'
import { GIVEAWAY_STATUS_LABELS, type StoreCatalog, type StoreGiveaway } from '@/lib/store'
import { cn } from '@/lib/utils'

function GiveawayCard({ giveaway }: { giveaway: StoreGiveaway }) {
  const active = giveaway.status === 'active'

  return (
    <article
      className={cn(
        'flex h-full flex-col gap-5 rounded-2xl border p-5',
        active ? 'border-border bg-card' : 'border-border/70 bg-card/50',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            'flex size-10 items-center justify-center rounded-xl border',
            active
              ? 'border-fuchsia-400/30 bg-fuchsia-400/10 text-fuchsia-200'
              : 'border-border bg-secondary/50 text-muted-foreground',
          )}
        >
          {active ? (
            <Gift className="size-5" aria-hidden="true" />
          ) : (
            <Trophy className="size-5" aria-hidden="true" />
          )}
        </span>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium',
            active
              ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
              : 'border-border bg-secondary/60 text-muted-foreground',
          )}
        >
          <span
            className={cn('size-1.5 rounded-full', active ? 'bg-emerald-400' : 'bg-muted-foreground')}
            aria-hidden="true"
          />
          {GIVEAWAY_STATUS_LABELS[giveaway.status]}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <h3
          className={cn(
            'text-lg font-semibold leading-snug tracking-tight text-pretty',
            !active && 'text-muted-foreground',
          )}
        >
          {giveaway.title}
        </h3>
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/80">
            Ödül
          </span>
          <span className="text-base font-medium leading-6 text-foreground">{giveaway.prize}</span>
        </div>
      </div>

      <p className="mt-auto border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
        {giveaway.status === 'ended' && giveaway.endedAt
          ? `Bitiş: ${formatAdminDate(giveaway.endedAt)}`
          : `Başlangıç: ${formatAdminDate(giveaway.createdAt)}`}
      </p>
    </article>
  )
}

export function GiveawayBoard({ initialCatalog }: { initialCatalog: StoreCatalog }) {
  const { data, error, mutate } = useSWR('store-catalog', fetchStoreCatalog, {
    fallbackData: initialCatalog,
    revalidateOnFocus: false,
  })
  const giveaways = (data ?? initialCatalog).giveaways
  const active = giveaways.filter((giveaway) => giveaway.status === 'active')
  const ended = giveaways.filter((giveaway) => giveaway.status === 'ended')

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-3 border-b border-border pb-8">
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-secondary/50 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          <Gift className="size-3.5" aria-hidden="true" />
          Feroxa Çekiliş
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Çekilişler</h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground text-pretty sm:text-base">
          Aktif çekilişleri ve ödüllerini buradan takip et. Sona eren çekilişler arşivde kalır.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/25 bg-red-500/5 px-4 py-3 text-sm text-red-200"
        >
          <span>Çekilişler güncellenemedi; son kaydedilen liste gösteriliyor.</span>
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

      {giveaways.length === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl border border-border bg-secondary/60 text-muted-foreground">
            <Gift className="size-5" aria-hidden="true" />
          </span>
          <h2 className="text-base font-semibold">Henüz çekiliş yok</h2>
          <p className="max-w-sm text-sm leading-6 text-muted-foreground text-pretty">
            Yönetici panelinden ilk çekilişi oluşturduğunda burada görünecek.
          </p>
        </section>
      ) : (
        <>
          <section aria-labelledby="active-giveaways-title" className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <h2 id="active-giveaways-title" className="text-lg font-semibold tracking-tight">
                Aktif Çekilişler
              </h2>
              <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                {active.length}
              </span>
            </div>
            {active.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm leading-6 text-muted-foreground">
                Şu anda aktif çekiliş yok. Yeni bir çekiliş başladığında burada görünecek.
              </p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {active.map((giveaway) => (
                  <li key={giveaway.id}>
                    <GiveawayCard giveaway={giveaway} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          {ended.length > 0 && (
            <section aria-labelledby="ended-giveaways-title" className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <h2 id="ended-giveaways-title" className="text-lg font-semibold tracking-tight">
                  Sona Erenler
                </h2>
                <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                  {ended.length}
                </span>
              </div>
              <ul className="grid gap-4 sm:grid-cols-2">
                {ended.map((giveaway) => (
                  <li key={giveaway.id}>
                    <GiveawayCard giveaway={giveaway} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
