import { getLeaderboard } from '@/lib/cinema/data'
import { SiteFooterCinema } from '@/components/cinema/site-footer-cinema'
import { CinemaNav } from '@/components/cinema/cinema-nav'
import { LeaderboardWidget } from '@/components/cinema/shelves'
import { TrendingUp } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Sıralama | En Çok İzleyenler' }
export const dynamic = 'force-dynamic'

export default async function LeaderboardPage() {
  const entries = await getLeaderboard(100)
  return (
    <div className="min-h-dvh bg-black text-foreground">
      <CinemaNav />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="flex items-center gap-2 text-3xl font-bold text-white">
          <TrendingUp className="size-7 text-[#ff6b3d]" aria-hidden="true" />
          En Çok İzleyenler
        </h1>
        <p className="mt-1 text-sm text-zinc-400">Üyelerin izlediği toplam film sayısına göre sıralama</p>

        <div className="mt-8 rounded-2xl border border-white/10 glass">
          {entries.length === 0 ? (
            <p className="p-10 text-center text-sm text-zinc-400">
              Henüz izleme kaydı yok. Sen ilk sıraya yerleşmek için film izle!
            </p>
          ) : (
            <ol className="divide-y divide-white/5">
              {entries.map((entry, index) => (
                <li key={entry.id} className="flex items-center gap-4 px-5 py-4">
                  <span
                    className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold ${
                      index === 0
                        ? 'bg-amber-400 text-black'
                        : index === 1
                          ? 'bg-zinc-300 text-black'
                          : index === 2
                            ? 'bg-amber-700 text-white'
                            : 'bg-white/5 text-zinc-400'
                    }`}
                  >
                    {index + 1}
                  </span>
                  {entry.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={entry.avatar_url} alt="" className="size-10 rounded-full object-cover" />
                  ) : (
                    <span className="grid size-10 place-items-center rounded-full bg-white/10 text-sm font-bold text-white">
                      {entry.username.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">
                      {entry.display_name ?? entry.username}
                    </span>
                    <span className="block text-xs text-zinc-500">@{entry.username}</span>
                  </span>
                  <span className="text-sm font-bold text-[#ff8a5c]">{entry.watch_count} film</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </main>
      <SiteFooterCinema />
    </div>
  )
}
