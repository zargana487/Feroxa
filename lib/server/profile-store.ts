import fs from 'node:fs'
import path from 'node:path'
import { Redis } from '@upstash/redis'
import type { FeroxyPlanId, FeroxyTier } from '@/lib/feroxy'
import type { BadgeId, Profile, SocialLink, WalletTransaction } from '@/lib/types'

export type Account = {
  id: string
  email: string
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
  // --- Sonradan eklenen alanlar: eski kayıtlarda yoktur, okunurken varsayılanlarla doldurulur. ---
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
}

export type Handle = {
  username: string
  ownerId: string
  profile: Profile
  links: SocialLink[]
  listedPrice: number | null
  // Beğenen hesap kimlikleri (hesap başına 1 beğeni).
  likes?: string[]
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

export type StoreState = {
  accounts: Record<string, Account>
  handles: Record<string, Handle>
  paymentRequests?: PaymentRequest[]
}

type LegacyEntry = [
  string,
  { profile: Profile; links: SocialLink[]; email: string; passwordHash: string; passwordSalt: string; token: string },
]

// Versioned storage keys. Names are never reused for a different shape: a breaking change adds a v2 key and migrates.
export const USERS_KEY = 'feroxabot_v1_users'
export const MARKET_KEY = 'feroxabot_v1_market'
// Key used by the first release; still read so existing accounts survive the rename.
const LEGACY_STATE_KEY = 'feroxabot:v1:state'
const DATA_FILE = path.join(process.cwd(), '.data', 'profiles.json')
const REDIS = process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN
  ? new Redis({ url: process.env.KV_REST_API_URL, token: process.env.KV_REST_API_TOKEN })
  : null

const globalForStore = globalThis as typeof globalThis & { feroxaFileState?: StoreState }

function emptyState(): StoreState {
  return { accounts: {}, handles: {} }
}

function isStoreState(value: unknown): value is StoreState {
  return typeof value === 'object' && value !== null && 'accounts' in value && 'handles' in value
}

// Eski kayıtlara yeni alanları ekler. Mevcut hiçbir veri silinmez veya değiştirilmez.
function normalizeState(state: StoreState): StoreState {
  let order = 0
  for (const account of Object.values(state.accounts)) {
    order += 1
    account.joinOrder ??= order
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
  }
  for (const handle of Object.values(state.handles)) {
    handle.likes ??= []
  }
  state.paymentRequests ??= []
  return state
}

// Accounts saved by the first storage version are a list of [username, record] pairs.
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

// Unrecognized data throws instead of returning an empty state, so a bad read can never overwrite saved accounts.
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

  // First read after the key rename: carry the old state over instead of starting empty.
  const legacy = await REDIS.get<unknown>(LEGACY_STATE_KEY)
  return legacy == null ? emptyState() : parseState(legacy)
}

// The market index is derived from handles; it is mirrored under its own key so listings can be read or exported separately.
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

// Each mutator runs against the latest state and is saved only if it returns without throwing.
// Aynı sunucu örneğindeki eşzamanlı yazmalar sıraya girer; böylece iki istek birbirinin değişikliğini ezmez.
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
