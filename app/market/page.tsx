import type { Metadata } from 'next'
import { MarketBoard } from '@/components/market/market-board'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteNav } from '@/components/layout/site-nav'

export const metadata: Metadata = {
  title: 'İsim Pazarı',
  description: 'Jeton ile profil isimlerini satın al, kendi isimlerini sat.',
}

export default function MarketPage() {
  return (
    <div className="min-h-dvh bg-black text-foreground">
      <SiteNav />
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6">
        <MarketBoard />
      </main>
      <SiteFooter />
    </div>
  )
}
