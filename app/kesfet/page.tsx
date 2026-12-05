import type { Metadata } from 'next'
import { DiscoverBoard } from '@/components/discover/discover-board'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteNav } from '@/components/layout/site-nav'

export const metadata: Metadata = {
  title: 'Keşfet',
  description: 'En çok görüntülenen profiller ve en zengin Jeton sahipleri.',
}

export default function DiscoverPage() {
  return (
    <div className="min-h-dvh bg-black text-foreground">
      <SiteNav />
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Keşfet</h1>
          <p className="text-sm text-muted-foreground">
            En çok görüntülenen profiller, en zengin Jeton sahipleri ve kazanılan rozetler.
          </p>
        </header>
        <DiscoverBoard />
      </main>
      <SiteFooter />
    </div>
  )
}
