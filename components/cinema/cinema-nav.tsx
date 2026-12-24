'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Flame, LogOut, Megaphone, Search, User } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { Title } from '@/lib/cinema/types'

interface SessionInfo {
  email: string
  username: string | null
  isAdmin: boolean
}

const NAV_LINKS = [
  { href: '/', label: 'Ana Sayfa' },
  { href: '/kesfet', label: 'Keşfet' },
  { href: '/filmler', label: 'Filmler' },
  { href: '/diziler', label: 'Diziler' },
  { href: '/siralama', label: 'Sıralama' },
]

export function CinemaNav() {
  const router = useRouter()
  const [session, setSession] = useState<SessionInfo | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [term, setTerm] = useState('')
  const [results, setResults] = useState<Title[]>([])
  const [menuOpen, setMenuOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return
      const { data: profile } = await supabase
        .from('profiles')
        .select('username, is_admin')
        .eq('id', data.session.user.id)
        .maybeSingle()
      setSession({
        email: data.session.user.email ?? '',
        username: profile?.username ?? null,
        isAdmin: profile?.is_admin ?? false,
      })
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!newSession) setSession(null)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current)
    if (!term.trim()) {
      setResults([])
      return
    }
    timer.current = setTimeout(async () => {
      const res = await fetch(`/api/cinema/search?q=${encodeURIComponent(term)}`)
      if (res.ok) {
        const json = await res.json()
        setResults(Array.isArray(json.results) ? json.results : [])
      }
    }, 250)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [term])

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    setSession(null)
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 glass-strong">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="grid size-9 place-items-center rounded-xl btn-cinema text-white">
            <Flame className="size-5" aria-hidden="true" />
          </span>
          <span className="text-xl font-bold tracking-tight cinema-gradient-text">FEROXA</span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Ana menü">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
            >
              {link.label}
            </Link>
          ))}
          <div className="group relative">
            <button
              type="button"
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
            >
              Kategoriler
            </button>
            <div className="invisible absolute left-0 top-full w-44 rounded-xl border border-white/10 p-1.5 opacity-0 glass-strong transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              {['Korku', 'Aksiyon', 'Bilim Kurgu', 'Dram', 'Komedi', 'Gerilim', 'Animasyon'].map((cat) => (
                <Link
                  key={cat}
                  href={`/kategori/${encodeURIComponent(cat)}`}
                  className="block rounded-lg px-3 py-2 text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white"
                >
                  {cat}
                </Link>
              ))}
            </div>
          </div>
        </nav>

        <div className="relative ml-auto hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
          <input
            type="search"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
            placeholder="Film veya dizi ara..."
            className="h-10 w-56 rounded-xl border border-white/10 bg-white/5 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff4d1c]/60 focus:outline-none lg:w-64"
            aria-label="Canlı arama"
          />
          {searchOpen && results.length > 0 && (
            <div className="absolute right-0 top-full mt-2 w-80 overflow-hidden rounded-xl border border-white/10 glass-strong">
              {results.map((t) => (
                <Link
                  key={t.id}
                  href={`/izle/${t.slug}`}
                  className="flex items-center gap-3 px-3 py-2.5 transition hover:bg-white/5"
                >
                  {t.poster_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.poster_url} alt="" className="h-12 w-8 rounded object-cover" />
                  ) : (
                    <span className="grid h-12 w-8 place-items-center rounded bg-white/5 text-xs text-zinc-500">?</span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-white">{t.title}</span>
                    <span className="block text-xs text-zinc-500">
                      {t.kind === 'series' ? 'Dizi' : 'Film'} · {t.year ?? ''}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <Link
          href="/reklam-ver"
          className="hidden h-10 items-center gap-2 rounded-xl border border-[#ff4d1c]/50 px-4 text-sm font-semibold text-[#ff8a5c] transition hover:bg-[#ff4d1c]/10 xl:inline-flex"
        >
          <Megaphone className="size-4" aria-hidden="true" />
          Reklam Ver
        </Link>

        {session ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 text-sm font-medium text-white transition hover:bg-white/10"
            >
              <User className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">{session.username ?? 'Hesap'}</span>
            </button>
            {menuOpen && (
              <div
                className="absolute right-0 top-full mt-2 w-44 rounded-xl border border-white/10 p-1.5 glass-strong"
                onMouseLeave={() => setMenuOpen(false)}
              >
                {session.isAdmin && (
                  <Link
                    href="/admin"
                    className="block rounded-lg px-3 py-2 text-sm text-white transition hover:bg-white/5"
                  >
                    Admin Paneli
                  </Link>
                )}
                <button
                  type="button"
                  onClick={signOut}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  Çıkış Yap
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden h-10 items-center rounded-xl border border-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/5 sm:inline-flex"
            >
              Giriş Yap
            </Link>
            <Link href="/register" className="inline-flex h-10 items-center rounded-xl btn-cinema px-4 text-sm font-semibold text-white">
              Kayıt Ol
            </Link>
          </div>
        )}
      </div>
    </header>
  )
}
