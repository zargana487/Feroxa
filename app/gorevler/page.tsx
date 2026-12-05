import type { Metadata } from 'next'
import { TasksPage } from '@/components/dashboard/tasks-page'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteNav } from '@/components/layout/site-nav'

export const metadata: Metadata = {
  title: 'Görevler',
  description: 'Günlük ödülleri topla, görevleri tamamla ve Jeton kazan.',
}

export default function TasksRoute() {
  return (
    <div className="min-h-dvh bg-black text-foreground">
      <SiteNav />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
        <TasksPage />
      </main>
      <SiteFooter />
    </div>
  )
}
