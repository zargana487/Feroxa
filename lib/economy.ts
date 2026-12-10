import { BADGE_IDS, feroxyBadgeId, isBadgeId } from '@/lib/badges'
import { NO_FEROXY, type FeroxyStatus } from '@/lib/feroxy'
import { fixJubbioUrl } from '@/lib/jubbio'
import type { BadgeId, Profile, SocialLink, WalletSnapshot } from '@/lib/types'

export const DAY_MS = 24 * 60 * 60 * 1000
export const START_COINS = 2_500
export const DAILY_REWARD = 40_000
export const DAILY_WEEK_REWARD = 100_000
export const DAILY_STREAK_LENGTH = 7
export const PROFILE_REWARD = 100_000
export const DISCORD_REWARD = 150_000
export const SHARE_REWARD = 30_000
export const INVITE_REWARD = 50_000
// Her benzersiz ziyaretçi bir profili yalnızca bir kez sayar; hedefe ulaşınca ödül otomatik verilir.
export const VIEW_MILESTONES = [
  { views: 100, reward: 100_000 },
  { views: 500, reward: 350_000 },
  { views: 1_000, reward: 750_000 },
] as const
export const MIN_LISTING_PRICE = 5_000
// 2 karakterlik nadir isimler için alt fiyat sınırı (değerleri 250K–500K+ Jeton).
export const RARE_HANDLE_MIN_PRICE = 250_000
export const RARE_HANDLE_LENGTH = 2
export const MAX_LISTING_PRICE = 1_000_000_000
export const MILLIONAIRE_BALANCE = 1_000_000
export const SHORT_HANDLE_MAX_LENGTH = 3
export const OG_LIMIT = 100
export const COLLECTOR_HANDLES = 3
export const VETERAN_STREAK = 14
export const GAMBLER_WIN = 50_000
export const JUBBIO_INVITE_URL = fixJubbioUrl(process.env.NEXT_PUBLIC_JUBBIO_INVITE_URL || 'https://jubbio.net')

// Seri 7. güne ulaştığında (ve her 7 günde bir) daha yüksek ödül verilir.
export function dailyRewardFor(streakDay: number): number {
  return streakDay % DAILY_STREAK_LENGTH === 0 ? DAILY_WEEK_REWARD : DAILY_REWARD
}

export function minimumListingPrice(username: string): number {
  return username.length <= RARE_HANDLE_LENGTH ? RARE_HANDLE_MIN_PRICE : MIN_LISTING_PRICE
}

export const EMPTY_WALLET: WalletSnapshot = {
  coins: 0,
  badges: [],
  handles: [],
  tasks: {
    dailyNextAt: null,
    shareNextAt: null,
    profileComplete: false,
    profileRewardClaimed: false,
    discordRewardClaimed: false,
    uniqueViews: 0,
    paidViewMilestones: [],
    invitedCount: 0,
    invitedCoins: 0,
  },
  transactions: [],
  feroxy: NO_FEROXY,
  dailyStreak: 0,
}

export type BadgeInput = {
  coins: number
  joinOrder: number
  ownedHandleCount: number
  ownsShortHandle: boolean
  bestStreak: number
  maxGameWin: number
  feroxy: FeroxyStatus
  granted: readonly string[]
  revoked: readonly string[]
}

export function computeBadges(input: BadgeInput): BadgeId[] {
  const earned = new Set<BadgeId>()
  if (input.joinOrder > 0 && input.joinOrder <= OG_LIMIT) earned.add('og')
  if (input.ownsShortHandle) earned.add('short')
  if (input.coins >= MILLIONAIRE_BALANCE) earned.add('millionaire')
  if (input.maxGameWin >= GAMBLER_WIN) earned.add('gambler')
  if (input.bestStreak >= VETERAN_STREAK) earned.add('veteran')
  if (input.ownedHandleCount >= COLLECTOR_HANDLES) earned.add('collector')
  if (input.feroxy.tier) earned.add(feroxyBadgeId(input.feroxy.tier))
  for (const badge of input.granted) if (isBadgeId(badge)) earned.add(badge)
  for (const badge of input.revoked) if (isBadgeId(badge)) earned.delete(badge)
  return BADGE_IDS.filter((badge) => earned.has(badge))
}

export function isProfileComplete(profile: Profile, links: SocialLink[]): boolean {
  return Boolean(profile.avatar_url) && profile.bio.trim().length > 0 && links.length > 0
}

export function nextAvailableAt(lastClaimedAt: string | null, cooldownMs: number, now = Date.now()): string | null {
  if (!lastClaimedAt) return null
  const readyAt = Date.parse(lastClaimedAt) + cooldownMs
  return readyAt > now ? new Date(readyAt).toISOString() : null
}

export function sharedTodayNextAt(lastSharedAt: string | null, now = new Date()): string | null {
  if (!lastSharedAt) return null
  const today = now.toISOString().slice(0, 10)
  if (lastSharedAt.slice(0, 10) !== today) return null
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString()
}
