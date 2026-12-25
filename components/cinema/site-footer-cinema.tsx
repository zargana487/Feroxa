import Link from 'next/link'

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-sky-500/15 bg-slate-950/60">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-10 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg btn-cinema text-xs font-black text-white">
            F▶
          </span>
          <span className="text-lg font-extrabold tracking-wider cinema-gradient-text">FEROXA</span>
        </div>
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-400">
          <Link href="/filmler" className="transition hover:text-sky-300">Filmler</Link>
          <Link href="/diziler" className="transition hover:text-sky-300">Diziler</Link>
          <Link href="/siralama" className="transition hover:text-sky-300">Sıralama</Link>
          <Link href="/reklam-ver" className="transition hover:text-sky-300">Reklam Ver</Link>
        </nav>
        <p className="text-xs text-slate-500">© {new Date().getFullYear()} Feroxa. Tüm hakları saklıdır.</p>
      </div>
    </footer>
  )
}

export { SiteFooter as SiteFooterCinema }
