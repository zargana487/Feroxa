import { getTitles } from '@/lib/cinema/data'
import { SiteFooterCinema } from '@/components/cinema/site-footer-cinema'
import { CinemaNav } from '@/components/cinema/cinema-nav'
import { EmptyShelf, TitleCard } from '@/components/cinema/shelves'
import type { Metadata } from 'next'

interface Props {
  params: Promise<{ category: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params
  return { title: `${decodeURIComponent(category)} Film ve Dizileri` }
}

export const dynamic = 'force-dynamic'

export default async function CategoryPage({ params }: Props) {
  const { category } = await params
  const decoded = decodeURIComponent(category)
  const titles = await getTitles({ category: decoded, status: 'published' })

  return (
    <div className="min-h-dvh bg-black text-foreground">
      <CinemaNav />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold text-white">{decoded}</h1>
        <p className="mt-1 text-sm text-zinc-400">{titles.length} içerik</p>
        <div className="mt-8">
          {titles.length === 0 ? (
            <EmptyShelf label="Bu kategoride" />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {titles.map((t) => (
                <TitleCard key={t.id} title={t} />
              ))}
            </div>
          )}
        </div>
      </main>
      <SiteFooterCinema />
    </div>
  )
}
