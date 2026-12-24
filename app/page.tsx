import { getActiveAds, getLeaderboard, getTitles } from '@/lib/cinema/data'
import { BannerAd } from '@/components/cinema/ads'
import { SiteFooterCinema } from '@/components/cinema/site-footer-cinema'
import { CinemaNav } from '@/components/cinema/cinema-nav'
import {
  CategoryBar,
  EmptyShelf,
  LeaderboardWidget,
  SidebarBanner,
  TitleCard,
  UpcomingShelf,
} from '@/components/cinema/shelves'
import { Film, Play, Sparkles } from 'lucide-react'
import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Feroxa | Sinema ve Dizi Platformu',
  description: 'Film ve dizi izle, puanla, sıralamada yüksel. Korku, aksiyon, bilim kurgu ve daha fazlası Feroxa\'da.',
}

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const [featured, published, upcoming, leaders, ads] = await Promise.all([
    getTitles({ status: 'published', limit: 5 }),
    getTitles({ status: 'published', limit: 12 }),
    getTitles({ status: 'upcoming', limit: 6 }),
    getLeaderboard(5),
    getActiveAds(),
  ])

  const hero = featured[0] ?? published[0] ?? null

  return (
    <div className="min-h-dvh bg-black text-foreground">
      <CinemaNav />
      <main>
        <BannerAd placement="home_top" className="mx-auto max-w-7xl px-4 pt-4 sm:px-6" />

        {/* Vitrin */}
        <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
          {hero ? (
            <div className="relative overflow-hidden rounded-3xl border border-white/10">
              {hero.backdrop_url || hero.poster_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={hero.backdrop_url ?? hero.poster_url ?? ''}
                  alt=""
                  className="h-[320px] w-full object-cover md:h-[440px]"
                />
              ) : (
                <div className="grid h-[320px] w-full place-items-center bg-zinc-900 md:h-[440px]">
                  <Film className="size-12 text-zinc-700" aria-hidden="true" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff4d1c]/90 px-3 py-1 text-xs font-bold text-white">
                  <Sparkles className="size-3" aria-hidden="true" />
                  Vitrin
                </span>
                <h1 className="mt-3 max-w-2xl text-3xl font-bold text-white md:text-5xl">{hero.title}</h1>
                <p className="mt-2 hidden max-w-xl text-sm text-zinc-300 md:block line-clamp-2">{hero.overview}</p>
                <Link
                  href={`/izle/${hero.slug}`}
                  className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl btn-cinema px-6 text-sm font-semibold text-white"
                >
                  <Play className="size-4" aria-hidden="true" />
                  Şimdi İzle
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-white/15 p-12 text-center glass">
              <Film className="mx-auto size-10 text-[#ff4d1c]" aria-hidden="true" />
              <h1 className="mt-4 text-2xl font-bold text-white">Feroxa'ya Hoş Geldin</h1>
              <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
                Vitrin şu an boş — içerikler yönetim panelinden eklendiğinde burada parlayacak.
              </p>
            </div>
          )}
        </section>

        {/* İçerik + yan kolon */}
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_300px]">
          <div className="space-y-10">
            <section>
              <h2 className="mb-4 text-xl font-bold text-white">Kategoriler</h2>
              <CategoryBar />
            </section>

            <section>
              <h2 className="mb-4 text-xl font-bold text-white">Öne Çıkanlar</h2>
              {published.length === 0 ? (
                <EmptyShelf label="Yayında" />
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                  {published.map((t) => (
                    <TitleCard key={t.id} title={t} />
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="mb-4 text-xl font-bold text-white">Yakında Gelecekler</h2>
              <UpcomingShelf titles={upcoming} />
            </section>
          </div>

          <aside className="space-y-6">
            <LeaderboardWidget entries={leaders} />
            <SidebarBanner
              html={ads.banners.find((b) => b.placement === 'sidebar' && b.type === 'banner_html')?.html_code}
              image={ads.banners.find((b) => b.placement === 'sidebar' && b.type === 'banner_image')?.image_url}
              clickUrl={ads.banners.find((b) => b.placement === 'sidebar')?.click_url}
            />
          </aside>
        </div>
      </main>
      <SiteFooterCinema />
    </div>
  )
}
