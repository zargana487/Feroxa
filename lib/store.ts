export const STORE_CATEGORIES = ['Oyun', 'Yazılım', 'Hesap', 'Hizmet', 'Diğer'] as const
export type StoreCategory = (typeof STORE_CATEGORIES)[number]

export const STOCK_STATUSES = ['in_stock', 'out_of_stock', 'preorder'] as const
export type StockStatus = (typeof STOCK_STATUSES)[number]

export const STOCK_STATUS_LABELS: Record<StockStatus, string> = {
  in_stock: 'Stokta',
  out_of_stock: 'Tükendi',
  preorder: 'Ön Sipariş',
}

export const GIVEAWAY_STATUS_LABELS = {
  active: 'Aktif',
  ended: 'Sona Erdi',
} as const
export type GiveawayStatus = keyof typeof GIVEAWAY_STATUS_LABELS

export const PRODUCT_TITLE_MAX = 80
export const PRODUCT_PRICE_TRY_MAX = 1_000_000
export const GIVEAWAY_TITLE_MAX = 100
export const GIVEAWAY_PRIZE_MAX = 120

export type StoreProduct = {
  id: string
  title: string
  category: StoreCategory
  priceTry: number
  stockStatus: StockStatus
  createdAt: string
  updatedAt: string
}

export type StoreGiveaway = {
  id: string
  title: string
  prize: string
  status: GiveawayStatus
  createdAt: string
  endedAt: string | null
}

export type StoreCatalog = {
  products: StoreProduct[]
  giveaways: StoreGiveaway[]
}

export function isStoreCategory(value: unknown): value is StoreCategory {
  return typeof value === 'string' && (STORE_CATEGORIES as readonly string[]).includes(value)
}

export function isStockStatus(value: unknown): value is StockStatus {
  return typeof value === 'string' && (STOCK_STATUSES as readonly string[]).includes(value)
}

export function isGiveawayStatus(value: unknown): value is GiveawayStatus {
  return value === 'active' || value === 'ended'
}

export const DEFAULT_EUR_TRY_RATE = 48

export function getEurTryRate(): number {
  const parsed = Number(process.env.NEXT_PUBLIC_EUR_TRY_RATE ?? '')
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_EUR_TRY_RATE
}

const tryFormatter = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const eurFormatter = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatTry(priceTry: number): string {
  return tryFormatter.format(priceTry)
}

export function formatEurFromTry(priceTry: number, rate = getEurTryRate()): string {
  return eurFormatter.format(priceTry / rate)
}

export function formatRate(rate = getEurTryRate()): string {
  return new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(rate)
}

export function formatStorePrice(priceTry: number, currency: 'TRY' | 'EUR', rate = getEurTryRate()): string {
  return currency === 'TRY' ? formatTry(priceTry) : formatEurFromTry(priceTry, rate)
}

export function sortStoreProducts(products: readonly StoreProduct[]): StoreProduct[] {
  return [...products].sort(
    (left, right) => right.createdAt.localeCompare(left.createdAt) || left.title.localeCompare(right.title, 'tr'),
  )
}

export function sortStoreGiveaways(giveaways: readonly StoreGiveaway[]): StoreGiveaway[] {
  const rank = (status: GiveawayStatus) => (status === 'active' ? 0 : 1)
  return [...giveaways].sort(
    (left, right) => rank(left.status) - rank(right.status) || right.createdAt.localeCompare(left.createdAt),
  )
}
