import { getTitles } from '@/lib/cinema/data'
import { SiteFooterCinema } from '@/components/cinema/site-footer-cinema'
import { CinemaNav } from '@/components/cinema/cinema-nav'
import { CategoryBar, EmptyShelf, TitleCard } from '@/components/cinema/shelves'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Keşfet' }
export const dynamic = 'force-dynamic'

export default async function DiscoverPage() {
  const titles = await getTitles({ status: 'published' })
  const upcoming = await getTitles({ status: 'upcoming' })
  return (
    <div className="min-h-dvh bg-black text-foreground">
      <CinemaNav />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold text-white">Keşfet</h1>
        <p className="mt-1 text-sm text-zinc-400">Tüm film ve dizileri keşfet</p>
        <div className="mt-6">
          <CategoryBar />
        </div>
        <div className="mt-8 space-y-12">
          <section>
            <h2 className="mb-4 text-xl font-bold text-white">Yayında</h2>
            {titles.length === 0 ? (
              <EmptyShelf label="Yayında" />
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {titles.map((t) => (
                  <TitleCard key={t.id} title={t} />
                ))}
              </div>
            )}
          </section>
          <section>
            <h2 className="mb-4 text-xl font-bold text-white">Yakında Gelecekler</h2>
            {upcoming.length === 0 ? (
              <EmptyShelf label="Yakında gelecek" />
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {upcoming.map((t) => (
                  <TitleCard key={t.id} title={t} />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
      <SiteFooterCinema />
    </div>
  )
}
