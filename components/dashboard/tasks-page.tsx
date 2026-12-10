'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { TasksSection } from '@/components/dashboard/tasks-section'
import { Spinner } from '@/components/ui/spinner'
import { EMPTY_WALLET } from '@/lib/economy'
import { loadOwnAccount, type AccountSnapshot } from '@/lib/local-store'

export function TasksPage() {
  const router = useRouter()
  const { data: account, mutate } = useSWR<AccountSnapshot | null>('own-account', loadOwnAccount, {
    revalidateOnFocus: false,
  })

  useEffect(() => {
    if (account === null) router.replace('/login')
  }, [account, router])

  if (!account) return <Spinner className="py-24" />

  return (
    <section
      aria-labelledby="tasks-title"
      className="min-w-0 rounded-2xl border border-border bg-card/80 p-5 backdrop-blur-xl sm:p-8"
    >
      <h1 id="tasks-title" className="mb-2 text-2xl font-semibold tracking-tight">
        Quests
      </h1>
      <p className="mb-6 text-sm text-muted-foreground">Complete quests, earn Coins, and spend them on the Handle Market.</p>
      <TasksSection
        wallet={account.wallet ?? EMPTY_WALLET}
        username={account.profile.username}
        onChanged={() => void mutate()}
      />
    </section>
  )
}
