'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import useSWR from 'swr'
import { LayoutDashboard, Sparkles } from 'lucide-react'
import { CoinBalance } from '@/components/economy/coin-balance'
import { fetchWallet } from '@/lib/economy-client'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/market', label: 'İsim Pazarı' },
  { href: '/kesfet', label: 'Keşfet' },
  { href: '/gorevler', label: 'Görevler' },
  { href: '/oyunlar', label: 'Oyunlar' },
  { href: '/dev-panel', label: 'Badge' },
] as const

export function SiteNav() {
  const pathname = usePathname()
  // undefined while loading, null when signed out, a wallet when signed in.
  const { data: wallet } = useSWR('wallet', fetchWallet, { revalidateOnFocus: false })

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-black/80 backdrop-blur-xl">
      <nav
        aria-label="Ana gezinme"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6"
      >
        <Link href="/" className="shrink-0 text-lg font-semibold tracking-tight">
          Feroxa Bot
        </Link>

        <ul className="order-last flex w-full items-center gap-1 overflow-x-auto sm:order-none sm:w-auto">
          {LINKS.map((link) => {
            const isActive = pathname === link.href
            return (
              <li key={link.href} className="shrink-0">
                <Link
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'block rounded-lg px-3 py-2 text-sm transition focus-visible:outline-2 focus-visible:outline-ring',
                    isActive ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {link.label}
                </Link>
              </li>
            )
          })}
          <li className="shrink-0">
            <Link
              href="/feroxy"
              aria-current={pathname === '/feroxy' ? 'page' : undefined}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-fuchsia-500/20 to-amber-400/20 px-3 py-2 text-sm font-semibold text-fuchsia-200 transition hover:from-fuchsia-500/30 hover:to-amber-400/30 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Sparkles className="size-4" aria-hidden="true" />
              Feroxy
            </Link>
          </li>
        </ul>

        <div className="flex min-w-0 items-center gap-2">
          {wallet ? (
            <>
              <CoinBalance coins={wallet.coins} />
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <LayoutDashboard className="size-4" aria-hidden="true" />
                Panel
              </Link>
            </>
          ) : wallet === null ? (
            <>
              <Link
                href="/login"
                className="rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
              >
                Giriş yap
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
              >
                Kayıt ol
              </Link>
            </>
          ) : null}
        </div>
      </nav>
    </header>
  )
}
