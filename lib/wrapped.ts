import type { SocialPlatformId } from '@/lib/social-platforms'

export const WRAPPED_YEAR = 2026

export type ProfileEvent = { type: 'link'; platform: SocialPlatformId } | { type: 'music' }

export type WrappedStats = {
  username: string
  displayName: string
  profileViews: number
  topPercent: number | null
  topLink: { platform: SocialPlatformId; clicks: number } | null
  song: { title: string; plays: number } | null
  effect: { label: string } | null
}

export const SAMPLE_WRAPPED: WrappedStats = {
  username: 'ornek',
  displayName: 'Örnek Popüler Kullanıcı',
  profileViews: 48213,
  topPercent: 1,
  topLink: { platform: 'instagram', clicks: 3921 },
  song: { title: 'Night Drive', plays: 1287 },
  effect: { label: 'Golden Crown' },
}

// Rank is 1-based: higherCount profiles have more views than the owner.
export function topPercentFor(higherCount: number, totalCount: number): number | null {
  if (totalCount === 0) return null
  return Math.max(1, Math.ceil(((higherCount + 1) / totalCount) * 100))
}
