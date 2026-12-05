import type { Metadata } from 'next'
import { PublicProfileLoader } from '@/components/profile/public-profile-loader'
import { normalizeUsername } from '@/lib/validation'

type ProfilePageProps = {
  params: Promise<{ username: string }>
}

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  const { username } = await params
  return { title: `@${normalizeUsername(username)}` }
}

export default async function PublicProfilePage({ params }: ProfilePageProps) {
  const { username } = await params
  return <PublicProfileLoader username={normalizeUsername(username)} />
}
