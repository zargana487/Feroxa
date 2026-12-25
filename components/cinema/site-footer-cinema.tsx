import Link from 'next/link'
import { Flame } from 'lucide-react'
import { CinemaNav } from '@/components/cinema/cinema-nav'

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 mt-16">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg btn-cinema text-white">
            <Flame className="size-4" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold cinema-gradient-text">FEROXA</span>
        </div>
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-zinc-400">
          <Link href="/filmler" className="transition hover:text-white">Filmler</Link>
          <Link href="/diziler" className="transition hover:text-white">Diziler</Link>
          <Link href="/siralama" className="transition hover:text-white">Sıralama</Link>
          <Link href="/reklam-ver" className="transition hover:text-white">Reklam Ver</Link>
        </nav>
        <p className="text-xs text-zinc-500">© {new Date().getFullYear()} Feroxa. Tüm hakları saklıdır.</p>
      </div>
    </footer>
  )
}
export { SiteFooter as SiteFooterCinema }
