import type { Metadata } from 'next'
import { FeroxyPage } from '@/components/feroxy/feroxy-page'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteNav } from '@/components/layout/site-nav'

export const metadata: Metadata = {
  title: 'Feroxy',
  description: 'Feroxy üyeliği: özel yazı tipleri, neon parlama, hareketli arka plan ve aylık evrimleşen rozet.',
}

export default function FeroxyRoute() {
  return (
    <div className="min-h-dvh bg-black text-foreground">
      <SiteNav />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-14 px-4 py-10 sm:px-6">
        <FeroxyPage />
      </main>
      <SiteFooter />
    </div>
  )
}
