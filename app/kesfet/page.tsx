import type { Metadata } from 'next'
import { DiscoverBoard } from '@/components/discover/discover-board'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteNav } from '@/components/layout/site-nav'

export const metadata: Metadata = {
  title: 'Discover',
  description: 'The most viewed profiles and the richest Coins holders.',
}

export default function DiscoverPage() {
  return (
    <div className="min-h-dvh bg-black text-foreground">
      <SiteNav />
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Discover</h1>
          <p className="text-sm text-muted-foreground">
            Most viewed profiles, richest Coins holders, and earned badges.
          </p>
        </header>
        <DiscoverBoard />
      </main>
      <SiteFooter />
    </div>
  )
}
