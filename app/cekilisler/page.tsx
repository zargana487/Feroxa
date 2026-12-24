import type { Metadata } from 'next'
import { GiveawayBoard } from '@/components/giveaways/giveaway-board'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteNav } from '@/components/layout/site-nav'
import { getStoreCatalog } from '@/lib/server/admin'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Çekilişler',
  description: 'Feroxa Bot aktif çekilişlerini ve ödüllerini takip et.',
}

export default async function GiveawaysPage() {
  const catalog = await getStoreCatalog()

  return (
    <div className="min-h-dvh bg-black text-foreground">
      <SiteNav />
      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <GiveawayBoard initialCatalog={catalog} />
      </main>
      <SiteFooter />
    </div>
  )
}
