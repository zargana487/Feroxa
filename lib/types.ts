import type { BadgeId } from '@/lib/badges'
import type { FeroxyStatus, ProfileStyle } from '@/lib/feroxy'
import type { CustomEffect, ProfileEffectId } from '@/lib/effects'
import type { SocialPlatformId } from '@/lib/social-platforms'
import type { WrappedStats } from '@/lib/wrapped'

export type { BadgeId } from '@/lib/badges'

export type BackgroundKind = 'preset' | 'image'

export type Profile = {
  id: string
  join_order?: number
  username: string
  display_name: string
  bio: string
  location: string
  avatar_url: string | null
  background_kind: BackgroundKind
  background_value: string
  overlay_text: string
  song_url: string | null
  song_title: string | null
  view_count: number
  // Feroxy görünüm ayarları; yalnızca sahibi aktif Feroxy üyesiyse uygulanır.
  style?: ProfileStyle | null
  // Profil efekti; premium efektler yalnızca sahibi aktif Feroxy ise döner.
  effect?: ProfileEffectId | null
  // Creator ayarları: özel efekt tasarımı ve profilde gizlenen rozetler.
  custom_effect?: CustomEffect | null
  hidden_badges?: BadgeId[]
}

export type SocialLink = {
  platform: SocialPlatformId
  url: string
}

export type SaveState = {
  status: 'idle' | 'saved' | 'error'
  message?: string
  fieldErrors?: Record<string, string>
}

export const INITIAL_SAVE_STATE: SaveState = { status: 'idle' }

export type WalletTransaction = {
  id: string
  amount: number
  label: string
  createdAt: string
}

export type HandleSummary = {
  username: string
  listedPrice: number | null
  isActive: boolean
}

export type TaskStatus = {
  dailyNextAt: string | null
  shareNextAt: string | null
  profileComplete: boolean
  profileRewardClaimed: boolean
  discordRewardClaimed: boolean
  uniqueViews: number
  paidViewMilestones: number[]
  invitedCount: number
  invitedCoins: number
}

export type WalletSnapshot = {
  coins: number
  badges: BadgeId[]
  handles: HandleSummary[]
  tasks: TaskStatus
  transactions: WalletTransaction[]
  feroxy: FeroxyStatus
  dailyStreak: number
}

export type AccountSnapshot = {
  profile: Profile
  links: SocialLink[]
  badges: BadgeId[]
  wallet?: WalletSnapshot
  // Herkese açık: sahibin aktif Feroxy üyeliği var mı (görünüm özellikleri için).
  feroxyActive?: boolean
  wrapped?: WrappedStats
}

export type MarketListing = {
  username: string
  price: number
}

export type Leaderboards = {
  topProfiles: { username: string; displayName: string; viewCount: number }[]
  topWallets: { username: string; coins: number; badges: BadgeId[] }[]
  topLiked: { username: string; displayName: string; likeCount: number }[]
}

export type FriendState = 'none' | 'sent' | 'received' | 'friends' | 'self'

export type ProfileSocial = {
  likeCount: number
  liked: boolean
  friendCount: number
  friendState: FriendState
  signedIn: boolean
}

export type PersonSummary = {
  accountId: string
  username: string
  displayName: string
  avatarUrl: string | null
}

export type FriendsOverview = {
  friends: PersonSummary[]
  incoming: PersonSummary[]
  sent: PersonSummary[]
}

export type AuthFormState = {
  error?: string
  message?: string
  email?: string
  username?: string
  fieldErrors?: Partial<Record<'email' | 'username' | 'password' | 'confirmPassword', string>>
} | null
