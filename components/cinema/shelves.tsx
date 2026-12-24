'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Film, Plus, TrendingUp } from 'lucide-react'
import type { LeaderboardEntry, Title } from '@/lib/cinema/types'
import { CATEGORIES } from '@/lib/cinema/categories'

export function TitleCard({ title }: { title: Title }) {
  return (
    <Link
      href={`/izle/${title.slug}`}
      className="group block overflow-hidden rounded-2xl border border-white/10 card-cinema"
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-zinc-900">
        {title.poster_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={title.poster_url}
            alt={title.title}
            loading="lazy"
            className="size-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid size-full place-items-center text-zinc-600">
            <Film className="size-10" aria-hidden="true" />
          </div>
        )}
        {title.imdb_rating !== null && (
          <span className="absolute right-2 top-2 rounded-lg bg-black/70 px-2 py-1 text-xs font-bold text-amber-400 backdrop-blur">
            IMDb {Number(title.imdb_rating).toFixed(1)}
          </span>
        )}
        {title.status === 'upcoming' && (
          <span className="absolute left-2 top-2 rounded-lg bg-[#ff4d1c] px-2 py-1 text-xs font-bold text-white">
            Yakında
          </span>
        )}
      </div>
      <div className="p-3">
        <h3 className="truncate text-sm font-semibold text-white">{title.title}</h3>
        <p className="mt-0.5 text-xs text-zinc-500">
          {title.kind === 'series' ? 'Dizi' : 'Film'}
          {title.year ? ` · ${title.year}` : ''}
          {title.categories.length > 0 ? ` · ${title.categories[0]}` : ''}
        </p>
      </div>
    </Link>
  )
}

export function EmptyShelf({ label }: { label: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">
      <Film className="mx-auto size-8 text-zinc-600" aria-hidden="true" />
      <p className="mt-3 text-sm text-zinc-400">{label} içerik henüz eklenmedi.</p>
      <p className="mt-1 text-xs text-zinc-600">İçerikler yönetim panelinden eklendiğinde burada görünecek.</p>
    </div>
  )
}

export function CategoryBar() {
  return (
    <div className="flex flex-wrap gap-2">
      <Link
        href="/kesfet"
        className="rounded-full border border-white/10 px-4 py-1.5 text-sm font-medium text-zinc-300 cinema-chip"
      >
        Tümü
      </Link>
      {CATEGORIES.map((cat) => (
        <Link
          key={cat}
          href={`/kategori/${encodeURIComponent(cat)}`}
          className="rounded-full border border-white/10 px-4 py-1.5 text-sm font-medium text-zinc-300 cinema-chip"
        >
          {cat}
        </Link>
      ))}
    </div>
  )
}

export function LeaderboardWidget({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <div className="rounded-2xl border border-white/10 p-5 glass">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-semibold text-white">
          <TrendingUp className="size-4 text-[#ff6b3d]" aria-hidden="true" />
          En Çok İzleyenler
        </h2>
        <Link href="/siralama" className="text-xs font-medium text-[#ff8a5c] transition hover:text-white">
          Tümü
        </Link>
      </div>
      {entries.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-500">Henüz izleme kaydı yok. İlk sıralara girmek için film izle!</p>
      ) : (
        <ol className="mt-4 space-y-2.5">
          {entries.slice(0, 5).map((entry, index) => (
            <li key={entry.id} className="flex items-center gap-3">
              <span
                className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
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
                <img src={entry.avatar_url} alt="" className="size-8 rounded-full object-cover" />
              ) : (
                <span className="grid size-8 place-items-center rounded-full bg-white/10 text-xs font-bold text-white">
                  {entry.username.slice(0, 2).toUpperCase()}
                </span>
              )}
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-white">
                {entry.display_name ?? entry.username}
              </span>
              <span className="text-xs font-semibold text-[#ff8a5c]">{entry.watch_count} film</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export function UpcomingShelf({ titles }: { titles: Title[] }) {
  if (titles.length === 0) return <EmptyShelf label="Yakında gelecek" />
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {titles.map((t) => (
        <TitleCard key={t.id} title={t} />
      ))}
    </div>
  )
}

export function SidebarBanner({ html, image, clickUrl }: { html?: string | null; image?: string | null; clickUrl?: string | null }) {
  if (html) return <div className="overflow-hidden rounded-2xl border border-white/10" dangerouslySetInnerHTML={{ __html: html }} />
  if (image) {
    const img = (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt="Reklam" className="w-full rounded-2xl border border-white/10 object-cover" />
    )
    return clickUrl ? (
      <a href={clickUrl} target="_blank" rel="noopener noreferrer">{img}</a>
    ) : (
      img
    )
  }
  return (
    <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center">
      <Plus className="mx-auto size-5 text-zinc-600" aria-hidden="true" />
      <p className="mt-2 text-xs text-zinc-500">Reklam alanı</p>
      <Link href="/reklam-ver" className="mt-1 inline-block text-xs font-semibold text-[#ff8a5c] transition hover:text-white">
        Reklam Ver
      </Link>
    </div>
  )
}

export function CinemaShellAd() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted) return null
  return null
}
