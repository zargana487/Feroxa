import type { Metadata } from 'next'
import { GamesBoard } from '@/components/games/games-board'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteNav } from '@/components/layout/site-nav'

export const metadata: Metadata = {
  title: 'Oyunlar',
  description: 'Feroxa Slot Makinesi ve Yazı / Tura ile Jetonunu katla.',
}

export default function GamesRoute() {
  return (
    <div className="min-h-dvh bg-black text-foreground">
      <SiteNav />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
        <GamesBoard />
      </main>
      <SiteFooter />
    </div>
  )
}
