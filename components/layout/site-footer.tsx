import Link from 'next/link'

export function SiteFooter() {
  return (
    <footer className="border-t border-border px-5 py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-xs text-muted-foreground sm:flex-row">
        <p>{`© ${new Date().getFullYear()} Feroxa Bot. Tüm hakları saklıdır.`}</p>
        <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <li>
            <Link href="/market" className="hover:text-foreground">
              İsim Pazarı
            </Link>
          </li>
          <li>
            <Link href="/kesfet" className="hover:text-foreground">
              Keşfet
            </Link>
          </li>
          <li>
            <Link href="/gorevler" className="hover:text-foreground">
              Görevler
            </Link>
          </li>
          <li>
            <Link href="/oyunlar" className="hover:text-foreground">
              Oyunlar
            </Link>
          </li>
          <li>
            <Link href="/feroxy" className="hover:text-foreground">
              Feroxy
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  )
}
