'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useUsernameAvailability } from '@/lib/cinema/use-username-availability'
import { AtSign, Check, Mail, KeyRound, ShieldCheck, Loader2, X } from 'lucide-react'

type Step = 'form' | 'otp' | 'done'

export default function RegisterPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('form')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [otp, setOtp] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const availability = useUsernameAvailability(username)
  const usernameTaken = availability === 'taken'
  const usernameReady = availability === 'available' && username.trim().length >= 3

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!usernameReady) {
      setError(usernameTaken ? 'Bu kullanıcı adı alınmış, lütfen başka bir tane seç.' : 'Kullanıcı adı en az 3 karakter olmalı ve boş kalamaz.')
      return
    }
    if (password.length < 6) {
      setError('Şifre en az 6 karakter olmalı.')
      return
    }
    setBusy(true)
    const supabase = createClient()
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username: username.trim().toLowerCase(), display_name: displayName.trim() || username.trim() },
        email_redirect_to: `${location.origin}/register`,
      },
    })
    setBusy(false)
    if (signUpError) {
      setError(signUpError.message.includes('already') ? 'Bu e-posta zaten kayıtlı.' : signUpError.message)
      return
    }
    // No session means confirmation is pending -> OTP screen.
    setInfo('E-postana 6 haneli doğrulama kodu gönderildi. Kodu aşağıya gir.')
    setStep('otp')
    void data
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const supabase = createClient()
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: 'email',
    })
    if (verifyError) {
      setBusy(false)
      setError('Kod geçersiz veya süresi dolmuş. Tekrar deneyin.')
      return
    }
    // Create the profile row with the reserved username.
    const { data: sessionData } = await supabase.auth.getSession()
    const uid = sessionData.session?.user.id
    if (uid) {
      await supabase.from('profiles').upsert({
        id: uid,
        username: username.trim().toLowerCase(),
        display_name: displayName.trim() || username.trim(),
      })
    }
    setBusy(false)
    setStep('done')
    router.refresh()
  }

  async function handleResend() {
    setError(null)
    setBusy(true)
    const supabase = createClient()
    await supabase.auth.resend({ email, type: 'signup' })
    setBusy(false)
    setInfo('Kod tekrar gönderildi.')
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-black px-4 text-foreground">
      <div className="w-full max-w-md rounded-3xl border border-white/10 p-8 glass">
        <h1 className="text-2xl font-bold cinema-gradient-text">Feroxa'ya Katıl</h1>

        {step === 'form' && (
          <form onSubmit={handleRegister} className="mt-6 space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-zinc-300">Kullanıcı Adı</span>
              <div className="relative mt-1">
                <AtSign className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  required
                  minLength={3}
                  className="h-11 w-full rounded-xl border border-white/10 bg-white/5 pl-9 pr-10 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff4d1c]/60 focus:outline-none"
                  placeholder="kullanici_adi"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2">
                  {availability === 'checking' && <Loader2 className="size-4 animate-spin text-zinc-500" aria-hidden="true" />}
                  {availability === 'available' && <Check className="size-4 text-emerald-400" aria-hidden="true" />}
                  {usernameTaken && <X className="size-4 text-red-400" aria-hidden="true" />}
                </span>
              </div>
            </label>
            {usernameTaken && <p className="-mt-2 text-xs text-red-400">Bu kullanıcı adı alınmış, başka bir tane seç.</p>}
            {availability === 'available' && <p className="-mt-2 text-xs text-emerald-400">Bu kullanıcı adı kullanılabilir.</p>}

            <label className="block">
              <span className="text-xs font-medium text-zinc-300">Görünen Ad (opsiyonel)</span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff4d1c]/60 focus:outline-none"
                placeholder="Adın"
              />
            </label>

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
                  minLength={6}
                  className="h-11 w-full rounded-xl border border-white/10 bg-white/5 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff4d1c]/60 focus:outline-none"
                  placeholder="En az 6 karakter"
                />
              </div>
            </label>

            {error && <p className="text-sm text-red-400">{error}</p>}

            <button
              type="submit"
              disabled={busy || usernameTaken || !usernameReady}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl btn-cinema text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              Kayıt Ol
            </button>
            <p className="text-center text-xs text-zinc-500">
              Zaten üye misin?{' '}
              <Link href="/login" className="font-semibold text-[#ff8a5c] transition hover:text-white">
                Giriş yap
              </Link>
            </p>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerify} className="mt-6 space-y-4">
            <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
              <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
              {info}
            </div>
            <label className="block">
              <span className="text-xs font-medium text-zinc-300">6 Haneli Doğrulama Kodu</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                required
                className="mt-1 h-12 w-full rounded-xl border border-white/10 bg-white/5 text-center text-lg font-bold tracking-[0.4em] text-white focus:border-[#ff4d1c]/60 focus:outline-none"
                placeholder="000000"
              />
            </label>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={busy || otp.length !== 6}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl btn-cinema text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              Doğrula
            </button>
            <button type="button" onClick={handleResend} disabled={busy} className="w-full text-center text-xs text-zinc-500 transition hover:text-zinc-300">
              Kod gelmedi mi? Tekrar gönder
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="mt-6 space-y-4 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-500/15">
              <Check className="size-7 text-emerald-400" aria-hidden="true" />
            </div>
            <p className="text-sm text-zinc-300">Hesabın doğrulandı! Artık film izleyip sıralamada yer alabilirsin.</p>
            <Link href="/" className="inline-flex h-11 items-center rounded-xl btn-cinema px-6 text-sm font-semibold text-white">
              Ana Sayfaya Dön
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
