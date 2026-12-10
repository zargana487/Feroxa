import { randomInt, randomUUID } from 'node:crypto'
import {
  DAY_MS,
  DISCORD_REWARD,
  JUBBIO_INVITE_URL,
  MAX_LISTING_PRICE,
  PROFILE_REWARD,
  SHARE_REWARD,
  dailyRewardFor,
  isProfileComplete,
  minimumListingPrice,
  nextAvailableAt,
  sharedTodayNextAt,
} from '@/lib/economy'
import { createDefaultProfile } from '@/lib/profile-defaults'
import {
  AccountError,
  accountBadges,
  buildWallet,
  findActiveHandle,
  requireAccountByToken,
} from '@/lib/server/accounts'
import {
  lookupAccount,
  lookupHandle,
  mutateState,
  readState,
  type Account,
  type Handle,
  type StoreState,
} from '@/lib/server/profile-store'
import { recordTransaction } from '@/lib/server/transactions'
import type { Leaderboards, MarketListing, WalletSnapshot } from '@/lib/types'

export { recordTransaction }

function requireOwnedHandle(state: StoreState, account: Account, username: string): Handle {
  const handle = lookupHandle(state, username)
  if (!handle || handle.ownerId !== account.id) throw new AccountError(404, 'This handle is not on your account.')
  return handle
}

// A seller who sells their active name keeps a valid profile by receiving a generated handle.
function createFallbackHandle(state: StoreState, ownerId: string): string {
  let username: string
  do {
    username = `user_${randomInt(1000, 10000)}`
  } while (lookupHandle(state, username))

  state.handles[username] = {
    username,
    ownerId,
    profile: createDefaultProfile(randomUUID(), username),
    links: [],
    listedPrice: null,
    likes: [],
  }
  return username
}

export async function getWallet(token: string): Promise<WalletSnapshot> {
  const state = await readState()
  return buildWallet(state, requireAccountByToken(state, token))
}

export async function claimDailyReward(token: string): Promise<WalletSnapshot> {
  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    if (nextAvailableAt(account.dailyClaimedAt, DAY_MS)) {
      throw new AccountError(409, 'The daily reward is not ready yet.')
    }

    // Claiming within 48 hours of the last claim continues the streak; a later claim restarts it at day 1.
    const keepsStreak =
      account.dailyClaimedAt !== null && Date.now() - Date.parse(account.dailyClaimedAt) <= 2 * DAY_MS
    const streak = keepsStreak ? (account.dailyStreak ?? 0) + 1 : 1
    account.dailyStreak = streak
    account.bestStreak = Math.max(account.bestStreak ?? 0, streak)
    account.dailyClaimedAt = new Date().toISOString()
    recordTransaction(account, dailyRewardFor(streak), `Daily login reward (day ${streak} of streak)`)
    return buildWallet(state, account)
  })
}

export async function claimProfileReward(token: string): Promise<WalletSnapshot> {
  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    const handle = findActiveHandle(state, account)
    if (account.profileRewardClaimed) throw new AccountError(409, 'This reward has already been claimed.')
    if (!isProfileComplete(handle.profile, handle.links)) {
      throw new AccountError(422, 'Add an avatar, a bio, and at least one link first.')
    }

    account.profileRewardClaimed = true
    recordTransaction(account, PROFILE_REWARD, 'Profile completion reward')
    return buildWallet(state, account)
  })
}

// Clicking the invite link cannot be verified server-side, so this reward is granted once on claim.
export async function claimDiscordReward(token: string): Promise<WalletSnapshot> {
  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    if (!JUBBIO_INVITE_URL) throw new AccountError(503, 'The Jubbio server link is not configured yet.')
    if (account.discordRewardClaimed) throw new AccountError(409, 'This reward has already been claimed.')

    account.discordRewardClaimed = true
    recordTransaction(account, DISCORD_REWARD, 'Jubbio server join reward')
    return buildWallet(state, account)
  })
}

export async function claimShareReward(token: string): Promise<WalletSnapshot> {
  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    if (sharedTodayNextAt(account.shareClaimedAt)) {
      throw new AccountError(409, "You already claimed today's share reward.")
    }

    account.shareClaimedAt = new Date().toISOString()
    recordTransaction(account, SHARE_REWARD, 'Profile share reward')
    return buildWallet(state, account)
  })
}

export async function listHandleForSale(token: string, username: string, price: number): Promise<WalletSnapshot> {
  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    const handle = requireOwnedHandle(state, account, username)
    const minimum = minimumListingPrice(handle.username)
    if (!Number.isInteger(price) || price < minimum || price > MAX_LISTING_PRICE) {
      throw new AccountError(
        422,
        `Price must be between ${minimum.toLocaleString('en-US')} and ${MAX_LISTING_PRICE.toLocaleString('en-US')} Coins.`,
      )
    }

    handle.listedPrice = price
    return buildWallet(state, account)
  })
}

export async function unlistHandle(token: string, username: string): Promise<WalletSnapshot> {
  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    const handle = requireOwnedHandle(state, account, username)

    handle.listedPrice = null
    return buildWallet(state, account)
  })
}

export async function switchActiveHandle(token: string, username: string): Promise<WalletSnapshot> {
  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    requireOwnedHandle(state, account, username)

    account.activeUsername = username
    return buildWallet(state, account)
  })
}

export async function buyHandle(token: string, username: string): Promise<WalletSnapshot> {
  return mutateState((state) => {
    const buyer = requireAccountByToken(state, token)
    const handle = lookupHandle(state, username)
    if (!handle || handle.listedPrice === null) throw new AccountError(404, 'This handle is not for sale.')
    if (handle.ownerId === buyer.id) throw new AccountError(422, 'You cannot buy your own handle.')

    const price = handle.listedPrice
    const seller = lookupAccount(state, handle.ownerId)
    if (!seller) throw new AccountError(409, 'The seller account was not found.')
    if (buyer.coins < price) throw new AccountError(402, 'Not enough Coins.')

    handle.ownerId = buyer.id
    handle.listedPrice = null
    recordTransaction(buyer, -price, `Handle purchased: @${username}`)
    recordTransaction(seller, price, `Handle sold: @${username}`)
    buyer.hasBoughtHandle = true

    if (seller.activeUsername === username) {
      seller.activeUsername = createFallbackHandle(state, seller.id)
    }
    return buildWallet(state, buyer)
  })
}

export async function getMarketListings(): Promise<MarketListing[]> {
  const state = await readState()
  return Object.values(state.handles)
    .flatMap((handle) => (handle.listedPrice === null ? [] : [{ username: handle.username, price: handle.listedPrice }]))
    .sort((a, b) => a.price - b.price)
}

export async function getLeaderboards(): Promise<Leaderboards> {
  const state = await readState()

  const topProfiles = Object.values(state.handles)
    .sort((a, b) => b.profile.view_count - a.profile.view_count)
    .slice(0, 10)
    .map((handle) => ({
      username: handle.username,
      displayName: handle.profile.display_name,
      viewCount: handle.profile.view_count,
    }))

  const topWallets = Object.values(state.accounts)
    .sort((a, b) => b.coins - a.coins)
    .slice(0, 10)
    .map((account) => ({
      username: account.activeUsername,
      coins: account.coins,
      badges: accountBadges(state, account),
    }))

  const topLiked = Object.values(state.handles)
    .filter((handle) => (handle.likes?.length ?? 0) > 0)
    .sort((a, b) => (b.likes?.length ?? 0) - (a.likes?.length ?? 0))
    .slice(0, 10)
    .map((handle) => ({
      username: handle.username,
      displayName: handle.profile.display_name,
      likeCount: handle.likes?.length ?? 0,
    }))

  return { topProfiles, topWallets, topLiked }
}
