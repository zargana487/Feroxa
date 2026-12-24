import { notFound } from 'next/navigation'
import { getActiveAds, getTitleBySlug } from '@/lib/cinema/data'
import { CinemaNav } from '@/components/cinema/cinema-nav'
import { SiteFooterCinema } from '@/components/cinema/site-footer-cinema'
import { BannerAd } from '@/components/cinema/ads'
import { WatchExperience } from '@/components/cinema/watch-experience'
import { Play, Star, Clock, Globe, Film } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const title = await getTitleBySlug(slug)
  if (!title) return { title: 'Bulunamadı' }
  return { title: title.title, description: title.overview ?? undefined }
}

export const dynamic = 'force-dynamic'

export default async function WatchPage({ params }: Props) {
  const { slug } = await params
  const [title, ads] = await Promise.all([getTitleBySlug(slug), getActiveAds()])
  if (!title) notFound()

  const cast = Array.isArray(title.cast_members) ? title.cast_members : []

  return (
    <div className="min-h-dvh bg-black text-foreground">
      <CinemaNav />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <WatchExperience title={title} preroll={ads.prerollEnabled ? ads.preroll : null} />

        <BannerAd placement="below_player" className="mt-6" />

        {/* 3 sütunlu bilgi alanı */}
        <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr_260px]">
          {/* Sol: afiş */}
          <div>
            {title.poster_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={title.poster_url} alt={title.title} className="w-full rounded-2xl border border-white/10 object-cover" />
            ) : (
              <div className="grid aspect-[2/3] w-full place-items-center rounded-2xl border border-white/10 bg-zinc-900">
                <Film className="size-10 text-zinc-700" aria-hidden="true" />
              </div>
            )}
            {title.trailer_url && (
              <a
                href={title.trailer_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                <Play className="size-4" aria-hidden="true" />
                Fragmanı İzle
              </a>
            )}
          </div>

          {/* Orta: bilgiler */}
          <div>
            <h1 className="text-3xl font-bold text-white">{title.title}</h1>
            {title.original_title && title.original_title !== title.title && (
              <p className="mt-1 text-sm text-zinc-500">{title.original_title}</p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-zinc-300">
              {title.imdb_rating !== null && (
                <span className="inline-flex items-center gap-1 font-bold text-amber-400">
                  <Star className="size-4" aria-hidden="true" />
                  {Number(title.imdb_rating).toFixed(1)}
                </span>
              )}
              {title.runtime && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-4 text-zinc-500" aria-hidden="true" />
                  {title.runtime} dk
                </span>
              )}
              {title.year && <span>{title.year}</span>}
              {title.country && (
                <span className="inline-flex items-center gap-1">
                  <Globe className="size-4 text-zinc-500" aria-hidden="true" />
                  {title.country}
                </span>
              )}
            </div>
            {title.categories.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {title.categories.map((cat) => (
                  <Link
                    key={cat}
                    href={`/kategori/${encodeURIComponent(cat)}`}
                    className="rounded-full border border-[#ff4d1c]/40 bg-[#ff4d1c]/10 px-3 py-1 text-xs font-medium text-[#ff8a5c] transition hover:bg-[#ff4d1c]/20"
                  >
                    {cat}
                  </Link>
                ))}
              </div>
            )}
            <p className="mt-5 whitespace-pre-line text-sm leading-7 text-zinc-300">{title.overview}</p>

            {cast.length > 0 && (
              <div className="mt-8">
                <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">Oyuncu Kadrosu</h2>
                <div className="mt-4 flex flex-wrap gap-4">
                  {cast.map((member, i) => (
                    <div key={`${member.name}-${i}`} className="flex w-24 flex-col items-center text-center">
                      {member.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={member.photo_url} alt={member.name} className="size-20 rounded-full border-2 border-[#ff4d1c]/40 object-cover" />
                      ) : (
                        <span className="grid size-20 place-items-center rounded-full border-2 border-[#ff4d1c]/40 bg-white/5 text-lg font-bold text-white">
                          {member.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <span className="mt-2 text-xs font-semibold text-white">{member.name}</span>
                      {member.role && <span className="text-[11px] text-zinc-500">{member.role}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sağ: boş / banner rezervi */}
          <div />
        </div>
      </main>
      <SiteFooterCinema />
    </div>
  )
}
