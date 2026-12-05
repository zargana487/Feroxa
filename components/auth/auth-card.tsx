import type { ReactNode } from 'react'
import Link from 'next/link'
import { Link2 } from 'lucide-react'

type AuthCardProps = {
  title: string
  description: string
  footer?: ReactNode
  children: ReactNode
}

export function AuthCard({ title, description, footer, children }: AuthCardProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 text-sm font-semibold text-foreground">
          <Link2 className="h-4 w-4" aria-hidden="true" />
          Feroxa Bot
        </Link>
        <section className="rounded-2xl border border-border bg-card p-6 shadow-2xl backdrop-blur-xl sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground text-pretty">{description}</p>
          <div className="mt-6">{children}</div>
        </section>
        {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
      </div>
    </main>
  )
}
