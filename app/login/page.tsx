'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { KeyRound, Mail, Loader2 } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const supabase = createClient()
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (signInError) {
      setError(signInError.message.includes('Email not confirmed')
        ? 'E-postan henüz doğrulanmamış. Lütfen e-postandaki kodu onayla.'
        : 'E-posta veya şifre hatalı.')
      return
    }
    router.push('/')
    router.refresh()
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-black px-4 text-foreground">
      <div className="w-full max-w-md rounded-3xl border border-white/10 p-8 glass">
        <h1 className="text-2xl font-bold cinema-gradient-text">Giriş Yap</h1>
        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-zinc-300">E-posta</span>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-11 w-full rounded-xl border border-white/10 bg-white/5 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff4d1c]/60 focus:outline-none"
                placeholder="ornek@eposta.com"
              />
            </div>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-zinc-300">Şifre</span>
            <div className="relative mt-1">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-11 w-full rounded-xl border border-white/10 bg-white/5 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff4d1c]/60 focus:outline-none"
                placeholder="Şifren"
              />
            </div>
          </label>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl btn-cinema text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            Giriş Yap
          </button>
          <p className="text-center text-xs text-zinc-500">
            Hesabın yok mu?{' '}
            <Link href="/register" className="font-semibold text-[#ff8a5c] transition hover:text-white">
              Kayıt ol
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
