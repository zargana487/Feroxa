import fs from 'node:fs'
import path from 'node:path'
import { Redis } from '@upstash/redis'
import type { AdminBadgeGrant } from '@/lib/admin'
import type { FeroxyPlanId, FeroxyTier } from '@/lib/feroxy'
import type { FtcMarketState } from '@/lib/ftc'
import type { StoreGiveaway, StoreProduct } from '@/lib/store'
import type { BadgeId, Profile, SocialLink, WalletTransaction } from '@/lib/types'

export type Account = {
  id: string
  email: string
  discordId?: string | null
  passwordHash: string
  passwordSalt: string
  token: string
  activeUsername: string
  coins: number
  hasBoughtHandle: boolean
  dailyClaimedAt: string | null
  profileRewardClaimed: boolean
  discordRewardClaimed: boolean
  shareClaimedAt: string | null
  transactions: WalletTransaction[]
  joinOrder?: number
  feroxyStartDate?: string | null
  feroxyUntil?: string | null
  feroxyPlan?: FeroxyPlanId | 'jeton' | 'dev' | null
  manualTier?: FeroxyTier | null
  grantedBadges?: BadgeId[]
  revokedBadges?: BadgeId[]
  dailyStreak?: number
  bestStreak?: number
  maxGameWin?: number
  friends?: string[]
  friendRequests?: string[]
  sentRequests?: string[]
  processedPayments?: string[]
  wheelSpunAt?: string | null
  redeemedPromos?: string[]
  ftcUnits?: number
  // Kayıt IP'sinin karması; aynı adresten ikinci davet ödülü verilmez.
  signupAddressHash?: string | null
  referredBy?: string | null
  invitedCount?: number
  invitedCoins?: number
}

export type Handle = {
  username: string
  ownerId: string
  profile: Profile
  links: SocialLink[]
  listedPrice: number | null
  likes?: string[]
  // Benzersiz görüntüleyicilerin IP karmaları; bir ziyaretçi profili yalnızca bir kez sayar.
  viewerHashes?: string[]
  paidViewMilestones?: number[]
  linkClicks?: Record<string, number>
  musicPlays?: number
}

export type PaymentRequest = {
  id: string
  accountId: string
  username: string
  method: 'paypal' | 'papara'
  plan: FeroxyPlanId
  reference: string
  createdAt: string
  status: 'pending' | 'approved' | 'rejected'
}

export type PromoCode = {
  code: string
  days: number
  maxUses: number
  usedBy: string[]
  createdAt: string
}

export type StoreState = {
  accounts: Record<string, Account>
  handles: Record<string, Handle>
  paymentRequests?: PaymentRequest[]
  promoCodes?: Record<string, PromoCode>
  ftcMarket?: FtcMarketState
  adminBadgeGrants?: AdminBadgeGrant[]
  products?: StoreProduct[]
  giveaways?: StoreGiveaway[]
}

type LegacyEntry = [
  string,
  { profile: Profile; links: SocialLink[]; email: string; passwordHash: string; passwordSalt: string; token: string },
]

export const USERS_KEY = 'feroxabot_v1_users'
export const MARKET_KEY = 'feroxabot_v1_market'
const LEGACY_STATE_KEY = 'feroxabot:v1:state'
const DATA_FILE = path.join(process.cwd(), '.data', 'profiles.json')
const REDIS = process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN
  ? new Redis({ url: process.env.KV_REST_API_URL, token: process.env.KV_REST_API_TOKEN })
  : null

const globalForStore = globalThis as typeof globalThis & { feroxaFileState?: StoreState }

function emptyState(): StoreState {
  return { accounts: {}, handles: {}, promoCodes: {}, adminBadgeGrants: [], products: [], giveaways: [] }
}

function isStoreState(value: unknown): value is StoreState {
  return typeof value === 'object' && value !== null && 'accounts' in value && 'handles' in value
}

function normalizeState(state: StoreState): StoreState {
  let order = 0
  for (const account of Object.values(state.accounts)) {
    order += 1
    account.joinOrder ??= order
    account.discordId ??= null
    account.feroxyStartDate ??= null
    account.feroxyUntil ??= null
    account.feroxyPlan ??= null
    account.manualTier ??= null
    account.grantedBadges ??= []
    account.revokedBadges ??= []
    account.dailyStreak ??= 0
    account.bestStreak ??= 0
    account.maxGameWin ??= 0
    account.friends ??= []
    account.friendRequests ??= []
    account.sentRequests ??= []
    account.processedPayments ??= []
    account.wheelSpunAt ??= null
    account.redeemedPromos ??= []
    account.ftcUnits ??= 0
    account.signupAddressHash ??= null
    account.referredBy ??= null
    account.invitedCount ??= 0
    account.invitedCoins ??= 0
  }
  for (const handle of Object.values(state.handles)) {
    handle.likes ??= []
    handle.viewerHashes ??= []
    handle.paidViewMilestones ??= []
    handle.linkClicks ??= {}
    handle.musicPlays ??= 0
  }
  state.paymentRequests ??= []
  state.promoCodes ??= {}
  state.adminBadgeGrants ??= []
  state.products ??= []
  state.giveaways ??= []
  return state
}

function migrateLegacy(entries: LegacyEntry[]): StoreState {
  const state = emptyState()
  for (const [, record] of entries) {
    const accountId = record.profile.id
    state.accounts[accountId] = {
      id: accountId,
      email: record.email,
      passwordHash: record.passwordHash,
      passwordSalt: record.passwordSalt,
      token: record.token,
      activeUsername: record.profile.username,
      coins: 0,
      hasBoughtHandle: false,
      dailyClaimedAt: null,
      profileRewardClaimed: false,
      discordRewardClaimed: false,
      shareClaimedAt: null,
      transactions: [],
    }
    state.handles[record.profile.username] = {
      username: record.profile.username,
      ownerId: accountId,
      profile: record.profile,
      links: record.links,
      listedPrice: null,
    }
  }
  return state
}

function parseState(raw: unknown): StoreState {
  const value = typeof raw === 'string' ? (JSON.parse(raw) as unknown) : raw
  if (Array.isArray(value)) return normalizeState(migrateLegacy(value as LegacyEntry[]))
  if (isStoreState(value)) return normalizeState(value)
  throw new Error('Profile store has an unrecognized format; refusing to overwrite it.')
}

function readFileState(): StoreState {
  if (globalForStore.feroxaFileState) return globalForStore.feroxaFileState

  let state: StoreState
  try {
    state = parseState(fs.readFileSync(DATA_FILE, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    state = emptyState()
  }
  globalForStore.feroxaFileState = state
  return state
}

async function readStoredState(): Promise<StoreState> {
  if (!REDIS) return readFileState()

  const stored = await REDIS.get<unknown>(USERS_KEY)
  if (stored != null) return parseState(stored)

  const legacy = await REDIS.get<unknown>(LEGACY_STATE_KEY)
  return legacy == null ? emptyState() : parseState(legacy)
}

function buildMarketIndex(state: StoreState): { username: string; price: number; ownerId: string }[] {
  return Object.values(state.handles).flatMap((handle) =>
    handle.listedPrice === null ? [] : [{ username: handle.username, price: handle.listedPrice, ownerId: handle.ownerId }],
  )
}

async function writeStoredState(state: StoreState): Promise<void> {
  if (REDIS) {
    await REDIS.set(USERS_KEY, state)
    await REDIS.set(MARKET_KEY, buildMarketIndex(state)).catch(() => undefined)
    return
  }

  globalForStore.feroxaFileState = state
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true })
    const temporaryFile = `${DATA_FILE}.tmp`
    fs.writeFileSync(temporaryFile, JSON.stringify(state))
    fs.renameSync(temporaryFile, DATA_FILE)
  } catch (error) {
    console.error('Profile data could not be written to disk; keeping it in memory only.', error)
  }
}

export async function readState(): Promise<StoreState> {
  return readStoredState()
}

let mutationQueue: Promise<unknown> = Promise.resolve()

export async function mutateState<T>(mutator: (state: StoreState) => T): Promise<T> {
  const run = async (): Promise<T> => {
    const state = await readStoredState()
    const result = mutator(state)
    await writeStoredState(state)
    return result
  }
  const pending = mutationQueue.then(run, run)
  mutationQueue = pending.catch(() => undefined)
  return pending
}

export function lookupHandle(state: StoreState, username: string): Handle | undefined {
  return Object.hasOwn(state.handles, username) ? state.handles[username] : undefined
}

export function lookupAccount(state: StoreState, accountId: string): Account | undefined {
  return Object.hasOwn(state.accounts, accountId) ? state.accounts[accountId] : undefined
}
