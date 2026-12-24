import type { FeroxyTier } from '@/lib/feroxy'

export const BADGE_IDS = [
  'owner',
  'dev',
  'verified',
  'vip',
  'trusted_seller',
  'trial',
  'bughunter',
  'feroxy_opal',
  'feroxy_emerald',
  'feroxy_gold',
  'feroxy_silver',
  'feroxy_bronze',
  'og',
  'millionaire',
  'gambler',
  'veteran',
  'collector',
  'short',
] as const

export type BadgeId = (typeof BADGE_IDS)[number]

export const BADGE_META: Record<BadgeId, { label: string; description: string }> = {
  og: { label: 'OG', description: 'One of the first 100 users to sign up.' },
  short: { label: 'Short Name', description: 'Has a username of 3 characters or fewer.' },
  millionaire: { label: 'Millionaire', description: 'Holds 1,000,000 Coins or more.' },
  gambler: { label: 'Gambler', description: 'Won 50,000 Coins or more in a single game.' },
  veteran: { label: 'Veteran', description: 'Claimed the daily reward 14 days in a row.' },
  collector: { label: 'Collector', description: 'Owns 3 or more usernames.' },
  feroxy_bronze: { label: 'Feroxy Bronze', description: 'Month 1 of Feroxy membership.' },
  feroxy_silver: { label: 'Feroxy Silver', description: 'Month 2 of Feroxy membership.' },
  feroxy_gold: { label: 'Feroxy Gold', description: 'Months 3–5 of Feroxy membership.' },
  feroxy_emerald: { label: 'Feroxy Emerald', description: 'Months 6–11 of Feroxy membership.' },
  feroxy_opal: { label: 'Feroxy Opal', description: 'Month 12 of Feroxy membership and beyond.' },
  bughunter: { label: 'Bug Hunter', description: 'Found and reported bugs on the site.' },
  dev: { label: 'Dev', description: 'Part of the Feroxa Bot development team.' },
  vip: { label: 'VIP', description: 'Special VIP member.' },
  verified: { label: 'Verified / Partner', description: 'Verified account or official partner.' },
  owner: { label: 'Owner Crown', description: 'Feroxa Bot sahibi ve kurucusu.' },
  trusted_seller: { label: 'Güvenilir Satıcı', description: 'Mağazada güvenilir satıcı olarak doğrulandı.' },
  trial: { label: 'Deneme Sürümü', description: 'Mağazada deneme sürümü erişimi.' },
}

// Yönetici panelinden atanabilen rozetler.
export const ADMIN_BADGES = ['owner', 'vip', 'trusted_seller', 'trial'] as const
export type AdminBadgeId = (typeof ADMIN_BADGES)[number]

export function isAdminBadge(value: unknown): value is AdminBadgeId {
  return typeof value === 'string' && (ADMIN_BADGES as readonly string[]).includes(value)
}

export function isBadgeId(value: unknown): value is BadgeId {
  return typeof value === 'string' && (BADGE_IDS as readonly string[]).includes(value)
}

export function feroxyBadgeId(tier: FeroxyTier): BadgeId {
  return `feroxy_${tier}` as BadgeId
}

export function feroxyTierOfBadge(badge: BadgeId): FeroxyTier | null {
  return badge.startsWith('feroxy_') ? (badge.slice('feroxy_'.length) as FeroxyTier) : null
}

// Geliştirici panelinden verilip alınabilen rozetler.
export const GRANTABLE_BADGES: readonly BadgeId[] = [
  'dev',
  'bughunter',
  'og',
  'vip',
  'millionaire',
  'gambler',
  'veteran',
  'verified',
  'collector',
  'short',
]
