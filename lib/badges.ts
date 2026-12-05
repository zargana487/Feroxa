import type { FeroxyTier } from '@/lib/feroxy'

export const BADGE_IDS = [
  'dev',
  'verified',
  'vip',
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
  og: { label: 'OG', description: 'Kayıt olan ilk 100 kullanıcıdan biri.' },
  short: { label: 'Kısa İsim', description: '3 karakter veya daha kısa bir kullanıcı adına sahip.' },
  millionaire: { label: 'Milyoner', description: '1.000.000 Jeton veya daha fazlasına sahip.' },
  gambler: { label: 'Kumarbaz', description: 'Tek oyunda 50.000 Jeton veya daha fazla kazandı.' },
  veteran: { label: 'Emektar', description: '14 gün üst üste günlük ödülünü aldı.' },
  collector: { label: 'Koleksiyoncu', description: '3 veya daha fazla kullanıcı adına sahip.' },
  feroxy_bronze: { label: 'Feroxy Bronz', description: 'Feroxy üyeliğinin 1. ayı.' },
  feroxy_silver: { label: 'Feroxy Gümüş', description: 'Feroxy üyeliğinin 2. ayı.' },
  feroxy_gold: { label: 'Feroxy Altın', description: 'Feroxy üyeliğinin 3–5. ayları.' },
  feroxy_emerald: { label: 'Feroxy Zümrüt', description: 'Feroxy üyeliğinin 6–11. ayları.' },
  feroxy_opal: { label: 'Feroxy Opal', description: 'Feroxy üyeliğinin 12. ayı ve sonrası.' },
  bughunter: { label: 'Bug Hunter', description: 'Sitedeki hataları bulup bildirdi.' },
  dev: { label: 'Dev', description: 'Feroxa Bot geliştirici ekibinden.' },
  vip: { label: 'VIP', description: 'Özel VIP üye.' },
  verified: { label: 'Onaylı / Partner', description: 'Onaylanmış hesap veya resmi partner.' },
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
