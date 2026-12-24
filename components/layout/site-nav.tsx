'use client'

import { Fragment, useCallback, useId, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import useSWR from 'swr'
import { Crown, KeyRound, LayoutDashboard, LogOut, Sparkles } from 'lucide-react'
import { AdminLoginModal } from '@/components/admin/admin-login-modal'
import { CoinBalance } from '@/components/economy/coin-balance'
import { fetchAdminSession, logoutAdmin } from '@/lib/admin-client'
import { fetchWallet } from '@/lib/economy-client'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/market', label: 'Handle Market' },
  { href: '/magaza', label: 'Mağaza' },
  { href: '/kesfet', label: 'Explore' },
  { href: '/gorevler', label: 'Quests' },
  { href: '/dev-panel', label: 'Badge' },
  { href: '/cekilisler', label: 'Çekilişler' },
] as const

const OWNER_TOOLTIP = 'Deneme Sürümü: Doğrulamasız satış yetkisi aktif'

export function SiteNav() {
  const pathname = usePathname()
  const router = useRouter()
  // undefined while loading, null when signed out, a wallet when signed in.
  const { data: wallet } = useSWR('wallet', fetchWallet, { revalidateOnFocus: false })
  const { data: adminSession, mutate: mutateAdminSession } = useSWR('admin-session', fetchAdminSession, {
    revalidateOnFocus: false,
  })
  const isOwner = adminSession?.owner === true
  const [loginOpen, setLoginOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const closeLogin = useCallback(() => setLoginOpen(false), [])
  const ownerTooltipId = useId().replace(/:/g, '')

  async function handleOwnerLogin() {
    await mutateAdminSession()
    setLoginOpen(false)
  }

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
    const loggedOut = await logoutAdmin()
    setLoggingOut(false)
    if (!loggedOut) return

    await mutateAdminSession({ owner: false }, { revalidate: false })
    if (pathname === '/yonetici') router.replace('/')
    router.refresh()
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-black/80 backdrop-blur-xl">
        <nav
          aria-label="Ana gezinme"
          className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6"
        >
          <Link href="/" className="shrink-0 text-lg font-semibold tracking-tight">
            Feroxa Bot
          </Link>

          <ul className="order-last flex w-full flex-wrap items-center gap-0.5 lg:order-none lg:w-auto">
            {LINKS.map((link) => {
              const isActive = pathname === link.href
              return (
                <Fragment key={link.href}>
                  <li className="shrink-0">
                    <Link
                      href={link.href}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'block rounded-lg px-2.5 py-2 text-sm transition focus-visible:outline-2 focus-visible:outline-ring',
                        isActive ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                  {link.href === '/cekilisler' && isOwner && (
                    <li className="shrink-0">
                      <Link
                        href="/yonetici"
                        aria-current={pathname === '/yonetici' ? 'page' : undefined}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-red-500/20 to-purple-500/25 px-2.5 py-2 text-sm font-semibold text-red-100 ring-1 ring-inset ring-red-400/40 transition hover:from-red-500/30 hover:to-purple-500/35 focus-visible:outline-2 focus-visible:outline-ring',
                          pathname === '/yonetici' && 'from-red-500/35 to-purple-500/40 ring-red-300/60',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="size-1.5 rounded-full bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.95)]"
                        />
                        Yönetici
                      </Link>
                    </li>
                  )}
                </Fragment>
              )
            })}
            <li className="shrink-0">
              <Link
                href="/feroxy"
                aria-current={pathname === '/feroxy' ? 'page' : undefined}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-fuchsia-500/20 to-amber-400/20 px-2.5 py-2 text-sm font-semibold text-fuchsia-200 transition hover:from-fuchsia-500/30 hover:to-amber-400/30 focus-visible:outline-2 focus-visible:outline-ring"
              >
                <Sparkles className="size-4" aria-hidden="true" />
                Feroxy
              </Link>
            </li>
          </ul>

          <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
            {wallet ? (
              <>
                <CoinBalance coins={wallet.coins} />
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  Dashboard
                </Link>
              </>
            ) : wallet === null ? (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                >
                  Sign up
                </Link>
              </>
            ) : null}

            {isOwner ? (
              <>
                <span
                  tabIndex={0}
                  aria-label="Owner"
                  aria-describedby={ownerTooltipId}
                  className="owner-badge owner-glow inline-flex cursor-default items-center gap-1.5 rounded-full border border-amber-300/60 bg-gradient-to-r from-amber-300/20 via-yellow-300/10 to-amber-500/25 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  <Crown className="size-3.5 text-amber-300" aria-hidden="true" />
                  Owner
                  <span
                    id={ownerTooltipId}
                    role="tooltip"
                    className="owner-tooltip pointer-events-none absolute right-4 top-full z-50 mt-2 w-64 rounded-lg border border-amber-400/30 bg-zinc-950 px-3 py-2 text-left text-xs font-medium normal-case leading-5 tracking-normal text-amber-100 shadow-2xl sm:right-6"
                  >
                    {OWNER_TOOLTIP}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
                >
                  <LogOut className="size-3.5" aria-hidden="true" />
                  Çıkış Yap
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                aria-haspopup="dialog"
                aria-label="Yönetici girişi"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-muted-foreground/70 transition hover:bg-secondary hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <KeyRound className="size-4" aria-hidden="true" />
                Yönetici
              </button>
            )}
          </div>
        </nav>
      </header>

      <AdminLoginModal open={loginOpen} onClose={closeLogin} onSuccess={handleOwnerLogin} />
    </>
  )
}
