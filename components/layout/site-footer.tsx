import Link from 'next/link'

export function SiteFooter() {
  return (
    <footer className="border-t border-border px-5 py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-xs text-muted-foreground sm:flex-row">
        <p>{`© ${new Date().getFullYear()} Feroxa Bot. All rights reserved.`}</p>
        <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <li>
            <Link href="/market" className="hover:text-foreground">
              Handle Market
            </Link>
          </li>
          <li>
            <Link href="/kesfet" className="hover:text-foreground">
              Explore
            </Link>
          </li>
          <li>
            <Link href="/gorevler" className="hover:text-foreground">
              Quests
            </Link>
          </li>
          <li>
            <Link href="/oyunlar" className="hover:text-foreground">
              Games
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
