import type { Metadata } from 'next'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteNav } from '@/components/layout/site-nav'
import { StoreView } from '@/components/store/store-view'
import { getStoreCatalog } from '@/lib/server/admin'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Mağaza',
  description: 'Feroxa mağazasındaki ürünleri TRY ve EUR fiyatlarıyla incele.',
}

export default async function StorePage() {
  const catalog = await getStoreCatalog()

  return (
    <div className="min-h-dvh bg-black text-foreground">
      <SiteNav />
      <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <StoreView initialCatalog={catalog} />
      </main>
      <SiteFooter />
    </div>
  )
}
