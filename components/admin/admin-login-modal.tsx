'use client'

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { AlertCircle, KeyRound, Loader2, LockKeyhole, ShieldCheck, X } from 'lucide-react'
import { loginAdmin } from '@/lib/admin-client'

type AdminLoginModalProps = {
  open: boolean
  onClose: () => void
  onSuccess: () => void | Promise<void>
}

const INPUT =
  'w-full rounded-xl border border-zinc-700 bg-zinc-900/80 py-3 pl-10 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus-visible:border-fuchsia-400/60 focus-visible:outline-2 focus-visible:outline-fuchsia-400/50 disabled:cursor-not-allowed disabled:opacity-60'

export function AdminLoginModal({ open, onClose, onSuccess }: AdminLoginModalProps) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const pendingRef = useRef(pending)
  pendingRef.current = pending
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const titleId = useId()
  const descriptionId = useId()
  const errorId = useId()

  useEffect(() => {
    if (!open) return

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 40)

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (!pendingRef.current) onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const panel = panelRef.current
      if (!panel) return
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0)
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [open])

  useEffect(() => {
    if (open) return
    setCode('')
    setError(null)
    setPending(false)
  }, [open])

  if (!open) return null

  function close() {
    if (pendingRef.current) return
    setCode('')
    setError(null)
    onCloseRef.current()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pendingRef.current) return

    const candidate = code.trim()
    if (!candidate) {
      setError('Yönetici erişim kodunu gir.')
      inputRef.current?.focus()
      return
    }

    setPending(true)
    setError(null)
    const result = await loginAdmin(candidate)
    if (!result.ok) {
      setPending(false)
      setError(result.message)
      inputRef.current?.focus()
      inputRef.current?.select()
      return
    }

    setPending(false)
    setCode('')
    setError(null)
    await onSuccess()
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.95)]"
      >
        <div
          aria-hidden="true"
          className="h-px w-full bg-gradient-to-r from-transparent via-red-500/70 to-fuchsia-500/70"
        />

        <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-6">
          <div className="flex items-start gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-red-500/30 bg-gradient-to-br from-red-500/20 via-zinc-900 to-fuchsia-500/20 text-red-200">
              <LockKeyhole className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1">
              <h2 id={titleId} className="text-lg font-semibold tracking-tight">
                Yönetici Girişi
              </h2>
              <p id={descriptionId} className="text-sm leading-5 text-zinc-400">
                Devam etmek için yönetici erişim kodunu gir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={pending}
            aria-label="Kapat"
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-zinc-400 disabled:opacity-50"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-4 px-6 pb-6 pt-4">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="admin-access-code"
              className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400"
            >
              Yönetici Erişim Kodu
            </label>
            <div className="relative">
              <KeyRound
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                id="admin-access-code"
                name="admin-access-code"
                type="password"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={code}
                onChange={(event) => {
                  setCode(event.target.value)
                  if (error) setError(null)
                }}
                placeholder="••••••••••••••••"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                disabled={pending}
                className={INPUT}
              />
            </div>
          </div>

          {error && (
            <p
              id={errorId}
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-200"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending || code.trim().length === 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-fuchsia-600 px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fuchsia-300"
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldCheck className="size-4" aria-hidden="true" />
            )}
            {pending ? 'Doğrulanıyor…' : 'Owner Yetkisiyle Giriş Yap'}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-center text-xs leading-5 text-zinc-500">
            <LockKeyhole className="size-3.5" aria-hidden="true" />
            Owner yetkisi yalnızca bu oturum için verilir.
          </p>
        </form>
      </div>
    </div>
  )
}
