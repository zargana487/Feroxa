import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { AdminDashboard } from '@/components/admin/admin-dashboard'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteNav } from '@/components/layout/site-nav'
import { getAdminSnapshot } from '@/lib/server/admin'
import { ADMIN_COOKIE, verifyAdminSessionToken } from '@/lib/server/admin-auth'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Yönetici',
  description: 'Feroxa Bot yönetici paneli.',
  robots: { index: false, follow: false },
}

export default async function AdminPage() {
  const cookieStore = await cookies()
  if (!verifyAdminSessionToken(cookieStore.get(ADMIN_COOKIE)?.value)) redirect('/')

  const snapshot = await getAdminSnapshot()

  return (
    <div className="min-h-dvh bg-black text-foreground">
      <SiteNav />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <AdminDashboard initialData={snapshot} />
      </main>
      <SiteFooter />
    </div>
  )
}
