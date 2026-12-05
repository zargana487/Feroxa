'use client'

import Link from 'next/link'
import useSWR from 'swr'
import { BadgeChips } from '@/components/economy/badge-chips'
import { Spinner } from '@/components/ui/spinner'
import { fetchJson } from '@/lib/economy-client'
import type { Leaderboards } from '@/lib/types'

const DISCOVER_API = '/api/discover'

export function DiscoverBoard() {
  const { data, error, isLoading } = useSWR(DISCOVER_API, () => fetchJson<Leaderboards>(DISCOVER_API))

  if (isLoading) return <Spinner className="py-10" />
  if (error || !data) return <p className="text-sm text-muted-foreground">Liste yüklenemedi. Sayfayı yenile.</p>

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section aria-labelledby="top-profiles-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        <h2 id="top-profiles-title" className="text-lg font-semibold">En çok görüntülenen</h2>
        <ol className="flex flex-col gap-3">
          {data.topProfiles.map((profile, index) => (
            <li key={profile.username} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-3">
                <span className="w-6 shrink-0 tabular-nums text-muted-foreground">{index + 1}.</span>
                <Link href={`/${profile.username}`} className="truncate font-medium hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                  {profile.displayName}
                </Link>
              </span>
              <span className="shrink-0 tabular-nums text-muted-foreground">{`${profile.viewCount.toLocaleString('tr-TR')} görüntülenme`}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="top-wallets-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        <h2 id="top-wallets-title" className="text-lg font-semibold">En zengin hesaplar</h2>
        <ol className="flex flex-col gap-3">
          {data.topWallets.map((wallet, index) => (
            <li key={wallet.username} className="flex flex-col gap-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="w-6 shrink-0 tabular-nums text-muted-foreground">{index + 1}.</span>
                  <span className="truncate font-medium">{`@${wallet.username}`}</span>
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">{`${wallet.coins.toLocaleString('tr-TR')} Jeton`}</span>
              </div>
              <BadgeChips badges={wallet.badges} />
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="top-liked-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 md:col-span-2">
        <h2 id="top-liked-title" className="text-lg font-semibold">En Çok Beğenilenler</h2>
        {(data.topLiked ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">Henüz beğenilen profil yok.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {data.topLiked.map((profile, index) => (
              <li key={profile.username} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="w-6 shrink-0 tabular-nums text-muted-foreground">{index + 1}.</span>
                  <Link href={`/${profile.username}`} className="truncate font-medium hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                    {profile.displayName}
                  </Link>
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">{`♥ ${profile.likeCount.toLocaleString('tr-TR')}`}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}
