'use client'

import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { Gift, Package, ShieldCheck, Users } from 'lucide-react'
import { BadgeManager } from '@/components/admin/badge-manager'
import { GiveawayManager } from '@/components/admin/giveaway-manager'
import { ProductManager } from '@/components/admin/product-manager'
import type { AdminSnapshot } from '@/lib/admin'
import { fetchAdminSnapshot } from '@/lib/admin-client'

export function AdminDashboard({ initialData }: { initialData: AdminSnapshot }) {
  const router = useRouter()
  const { data, mutate } = useSWR('admin-snapshot', fetchAdminSnapshot, {
    fallbackData: initialData,
    revalidateOnFocus: false,
  })
  const snapshot = data ?? initialData

  const applySnapshot = useCallback(
    (next: AdminSnapshot) => {
      void mutate(next, { revalidate: false })
    },
    [mutate],
  )

  const handleUnauthorized = useCallback(() => {
    router.replace('/')
    router.refresh()
  }, [router])

  const stats = [
    { label: 'Kayıtlı kullanıcı', value: snapshot.stats.users, icon: Users },
    { label: 'Mağaza ürünü', value: snapshot.stats.products, icon: Package },
    { label: 'Aktif çekiliş', value: snapshot.stats.activeGiveaways, icon: Gift },
  ] as const

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-5 border-b border-border pb-7">
        <div className="flex flex-col gap-3">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-red-500/30 bg-gradient-to-r from-red-500/10 to-purple-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-red-200">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.9)]"
            />
            Owner Mode
          </span>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Yönetici Paneli</h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground text-pretty">
            Rozetleri yönet, mağaza ürünlerini ekle veya düzenle, çekilişleri başlat ve sonlandır. Yaptığın
            değişiklikler kaydedildiği anda yayına alınır.
          </p>
        </div>
        <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber-300" aria-hidden="true" />
          <span>
            Owner yetkisi etkin. Çıkış yaptığında bu panel ve yönetim uçları tekrar kilitlenir.
          </span>
        </p>
      </header>

      <dl className="grid gap-3 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4"
          >
            <div className="flex flex-col gap-1">
              <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
              <dd className="font-mono text-2xl font-semibold tabular-nums tracking-tight">
                {value.toLocaleString('tr-TR')}
              </dd>
            </div>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/50 text-muted-foreground">
              <Icon className="size-5" aria-hidden="true" />
            </span>
          </div>
        ))}
      </dl>

      <BadgeManager
        grants={snapshot.grants}
        onSnapshot={applySnapshot}
        onUnauthorized={handleUnauthorized}
      />
      <ProductManager
        products={snapshot.products}
        onSnapshot={applySnapshot}
        onUnauthorized={handleUnauthorized}
      />
      <GiveawayManager
        giveaways={snapshot.giveaways}
        onSnapshot={applySnapshot}
        onUnauthorized={handleUnauthorized}
      />
    </div>
  )
}
