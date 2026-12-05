'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { FullScreenSpinner } from '@/components/ui/spinner'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { getSessionAccount, loadOwnAccount, signOut, type AccountSnapshot } from '@/lib/local-store'

const OWN_ACCOUNT_SWR_KEY = 'own-account'

export function DashboardGate() {
  const router = useRouter()
  const { data: account, mutate } = useSWR<AccountSnapshot | null>(OWN_ACCOUNT_SWR_KEY, loadOwnAccount, {
    revalidateOnFocus: false,
  })

  useEffect(() => {
    if (account === null) router.replace('/login')
  }, [account, router])

  if (!account) {
    return <FullScreenSpinner />
  }

  function handleSignOut() {
    signOut()
    void mutate(null, false)
  }

  // The save already updated the local copy; re-fetching here could race the background sync and show stale data.
  function handleSaved() {
    void mutate(getSessionAccount(), false)
  }

  // Economy actions change state that exists only on the server (balance, owned names), so re-fetch it.
  function handleEconomyChanged() {
    void mutate()
  }

  return (
    <DashboardShell
      account={account}
      onSaved={handleSaved}
      onEconomyChanged={handleEconomyChanged}
      onSignOut={handleSignOut}
    />
  )
}
