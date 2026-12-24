import type { BadgeId } from '@/lib/badges'
import type { StoreGiveaway, StoreProduct } from '@/lib/store'

export type AdminBadgeGrant = {
  id: string
  accountId: string
  username: string
  badge: BadgeId
  assignedAt: string
}

export type AdminStats = {
  users: number
  products: number
  activeGiveaways: number
}

export type AdminSnapshot = {
  grants: AdminBadgeGrant[]
  products: StoreProduct[]
  giveaways: StoreGiveaway[]
  stats: AdminStats
}

const dateTimeFormatter = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })

export function formatAdminDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date)
}
