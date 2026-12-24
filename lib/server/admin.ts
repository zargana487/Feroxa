import { randomUUID } from 'node:crypto'
import type { AdminSnapshot } from '@/lib/admin'
import { isAdminBadge } from '@/lib/badges'
import {
  GIVEAWAY_PRIZE_MAX,
  GIVEAWAY_TITLE_MAX,
  PRODUCT_PRICE_TRY_MAX,
  PRODUCT_TITLE_MAX,
  isStockStatus,
  isStoreCategory,
  sortStoreGiveaways,
  sortStoreProducts,
  type StoreCatalog,
  type StoreCategory,
  type StockStatus,
} from '@/lib/store'
import { AccountError } from '@/lib/server/accounts'
import { lookupAccount, mutateState, readState, type Account, type StoreState } from '@/lib/server/profile-store'

type ProductInput = {
  title: string
  category: string
  priceTry: number
  stockStatus: string
}

type GiveawayInput = {
  title: string
  prize: string
}

function findTargetAccount(state: StoreState, rawTarget: string): Account | undefined {
  const raw = rawTarget.trim()
  if (!raw) return undefined

  const byAccountId = lookupAccount(state, raw)
  if (byAccountId) return byAccountId

  for (const handle of Object.values(state.handles)) {
    if (handle.profile.id === raw) return lookupAccount(state, handle.ownerId)
  }

  const lowered = raw.toLowerCase()
  if (lowered.includes('@') && !lowered.startsWith('@')) {
    const byEmail = Object.values(state.accounts).find((account) => account.email.toLowerCase() === lowered)
    if (byEmail) return byEmail
  }

  const handleName = lowered.replace(/^@/, '')
  const byUsername = Object.values(state.handles).find((handle) => handle.username.toLowerCase() === handleName)
  if (byUsername) return lookupAccount(state, byUsername.ownerId)

  const byDiscordId = Object.values(state.accounts).find((account) => account.discordId === raw)
  if (byDiscordId) return byDiscordId

  if (raw.startsWith('#')) {
    const order = Number(raw.slice(1))
    if (Number.isInteger(order) && order > 0) {
      const byOrder = Object.values(state.accounts).find((account) => account.joinOrder === order)
      if (byOrder) return byOrder
    }
  }

  return undefined
}

function requireTargetAccount(state: StoreState, target: string): Account {
  const account = findTargetAccount(state, target)
  if (!account) {
    throw new AccountError(404, "Kullanıcı bulunamadı. Kullanıcı adını, Discord ID'yi veya hesap ID'sini kontrol et.")
  }
  return account
}

export async function adminAssignBadge(target: string, badge: string): Promise<void> {
  if (!isAdminBadge(badge)) throw new AccountError(422, 'Geçersiz rozet seçimi.')

  await mutateState((state) => {
    const account = requireTargetAccount(state, target)
    const grants = state.adminBadgeGrants ?? []
    if (grants.some((grant) => grant.accountId === account.id && grant.badge === badge)) {
      throw new AccountError(409, 'Bu rozet kullanıcıya zaten atanmış.')
    }

    grants.push({
      id: randomUUID(),
      accountId: account.id,
      username: account.activeUsername,
      badge,
      assignedAt: new Date().toISOString(),
    })
    state.adminBadgeGrants = grants
    account.grantedBadges = Array.from(new Set([...(account.grantedBadges ?? []), badge]))
    account.revokedBadges = (account.revokedBadges ?? []).filter((item) => item !== badge)
  })
}

export async function adminRemoveBadge(grantId: string): Promise<void> {
  if (!grantId) throw new AccountError(400, 'Rozet ataması belirtilmedi.')

  await mutateState((state) => {
    const grants = state.adminBadgeGrants ?? []
    const grant = grants.find((item) => item.id === grantId)
    if (!grant) throw new AccountError(404, 'Rozet ataması bulunamadı.')

    state.adminBadgeGrants = grants.filter((item) => item.id !== grantId)
    const account = lookupAccount(state, grant.accountId)
    if (account) {
      account.grantedBadges = (account.grantedBadges ?? []).filter((item) => item !== grant.badge)
      account.revokedBadges = Array.from(new Set([...(account.revokedBadges ?? []), grant.badge]))
    }
  })
}

function parseProductInput(input: ProductInput): {
  title: string
  category: StoreCategory
  priceTry: number
  stockStatus: StockStatus
} {
  const title = input.title.trim()
  if (title.length < 2 || title.length > PRODUCT_TITLE_MAX) {
    throw new AccountError(422, `Ürün başlığı 2–${PRODUCT_TITLE_MAX} karakter olmalı.`)
  }
  if (!isStoreCategory(input.category)) throw new AccountError(422, 'Geçerli bir kategori seç.')
  if (!Number.isFinite(input.priceTry) || input.priceTry <= 0 || input.priceTry > PRODUCT_PRICE_TRY_MAX) {
    throw new AccountError(422, "Fiyat 0'dan büyük ve en fazla 1.000.000 ₺ olmalı.")
  }
  const priceTry = Math.round(input.priceTry * 100) / 100
  if (priceTry <= 0) throw new AccountError(422, "Fiyat 0'dan büyük olmalı.")
  if (!isStockStatus(input.stockStatus)) throw new AccountError(422, 'Geçerli bir stok durumu seç.')

  return { title, category: input.category, priceTry, stockStatus: input.stockStatus }
}

export async function adminCreateProduct(input: ProductInput): Promise<void> {
  const product = parseProductInput(input)
  const now = new Date().toISOString()

  await mutateState((state) => {
    state.products ??= []
    state.products.unshift({
      id: randomUUID(),
      ...product,
      createdAt: now,
      updatedAt: now,
    })
  })
}

export async function adminUpdateProduct(id: string, input: ProductInput): Promise<void> {
  if (!id) throw new AccountError(400, 'Ürün belirtilmedi.')
  const product = parseProductInput(input)

  await mutateState((state) => {
    const existing = (state.products ?? []).find((item) => item.id === id)
    if (!existing) throw new AccountError(404, 'Ürün bulunamadı.')
    Object.assign(existing, product, { updatedAt: new Date().toISOString() })
  })
}

export async function adminDeleteProduct(id: string): Promise<void> {
  if (!id) throw new AccountError(400, 'Ürün belirtilmedi.')

  await mutateState((state) => {
    const products = state.products ?? []
    if (!products.some((item) => item.id === id)) throw new AccountError(404, 'Ürün bulunamadı.')
    state.products = products.filter((item) => item.id !== id)
  })
}

function parseGiveawayInput(input: GiveawayInput): GiveawayInput {
  const title = input.title.trim()
  const prize = input.prize.trim()
  if (title.length < 2 || title.length > GIVEAWAY_TITLE_MAX) {
    throw new AccountError(422, `Çekiliş başlığı 2–${GIVEAWAY_TITLE_MAX} karakter olmalı.`)
  }
  if (prize.length < 2 || prize.length > GIVEAWAY_PRIZE_MAX) {
    throw new AccountError(422, `Ödül 2–${GIVEAWAY_PRIZE_MAX} karakter olmalı.`)
  }
  return { title, prize }
}

export async function adminCreateGiveaway(input: GiveawayInput): Promise<void> {
  const giveaway = parseGiveawayInput(input)

  await mutateState((state) => {
    state.giveaways ??= []
    state.giveaways.unshift({
      id: randomUUID(),
      ...giveaway,
      status: 'active',
      createdAt: new Date().toISOString(),
      endedAt: null,
    })
  })
}

export async function adminEndGiveaway(id: string): Promise<void> {
  if (!id) throw new AccountError(400, 'Çekiliş belirtilmedi.')

  await mutateState((state) => {
    const giveaway = (state.giveaways ?? []).find((item) => item.id === id)
    if (!giveaway) throw new AccountError(404, 'Çekiliş bulunamadı.')
    if (giveaway.status === 'ended') throw new AccountError(409, 'Bu çekiliş zaten sona ermiş.')
    giveaway.status = 'ended'
    giveaway.endedAt = new Date().toISOString()
  })
}

export async function getAdminSnapshot(): Promise<AdminSnapshot> {
  const state = await readState()
  const grants = [...(state.adminBadgeGrants ?? [])].sort((left, right) =>
    right.assignedAt.localeCompare(left.assignedAt),
  )
  const products = sortStoreProducts(state.products ?? [])
  const giveaways = sortStoreGiveaways(state.giveaways ?? [])

  return {
    grants,
    products,
    giveaways,
    stats: {
      users: Object.keys(state.accounts).length,
      products: products.length,
      activeGiveaways: giveaways.filter((giveaway) => giveaway.status === 'active').length,
    },
  }
}

export async function getStoreCatalog(): Promise<StoreCatalog> {
  const state = await readState()
  return {
    products: sortStoreProducts(state.products ?? []),
    giveaways: sortStoreGiveaways(state.giveaways ?? []),
  }
}
