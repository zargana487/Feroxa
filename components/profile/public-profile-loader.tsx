'use client'

import useSWR from 'swr'
import { ProfileExperience } from '@/components/profile/profile-experience'
import { FullScreenSpinner } from '@/components/ui/spinner'
import { fetchPublicProfile } from '@/lib/local-store'

type PublicProfileLoaderProps = {
  username: string
}

export function PublicProfileLoader({ username }: PublicProfileLoaderProps) {
  const { data } = useSWR(['public-profile', username] as const, ([, handle]) => fetchPublicProfile(handle), {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  })

  if (data === undefined) {
    return <FullScreenSpinner label="Loading profile..." />
  }

  if (data === null) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-black px-6 text-center">
        <h1 className="text-xl font-semibold">Profile not found</h1>
        <p className="max-w-full break-all text-sm text-muted-foreground">No profile named @{username} exists.</p>
      </main>
    )
  }

  return <ProfileExperience
      profile={data.profile}
      links={data.links}
      viewCount={data.profile.view_count}
      badges={data.badges}
      feroxyActive={data.feroxyActive}
    />
}
