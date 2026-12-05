import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">404</p>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold text-foreground text-balance">Sayfa bulunamadı</h1>
        <p className="text-sm leading-6 text-muted-foreground text-pretty">
          Aradığın profil ya da sayfa mevcut değil.
        </p>
      </div>
      <Link
        href="/"
        className="inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Ana sayfaya dön
      </Link>
    </main>
  )
}
