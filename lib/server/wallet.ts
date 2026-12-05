import { randomInt, randomUUID } from 'node:crypto'
import {
  DAILY_REWARD,
  DAY_MS,
  DISCORD_REWARD,
  JUBBIO_INVITE_URL,
  MAX_LISTING_PRICE,
  minimumListingPrice,
  PROFILE_REWARD,
  SHARE_REWARD,
  isProfileComplete,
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
import type { Leaderboards, MarketListing, WalletSnapshot } from '@/lib/types'

const MAX_TRANSACTIONS = 30

export function recordTransaction(account: Account, amount: number, label: string): void {
  account.coins += amount
  const entry = { id: randomUUID(), amount, label, createdAt: new Date().toISOString() }
  account.transactions = [entry, ...account.transactions].slice(0, MAX_TRANSACTIONS)
}

function requireOwnedHandle(state: StoreState, account: Account, username: string): Handle {
  const handle = lookupHandle(state, username)
  if (!handle || handle.ownerId !== account.id) throw new AccountError(404, 'Bu isim hesabında değil.')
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
      throw new AccountError(409, 'Günlük ödül henüz hazır değil.')
    }

    // 24 saat ile 48 saat arasında alınan ödül seriyi sürdürür; daha geç alınırsa seri 1'e döner.
    const keepsStreak =
      account.dailyClaimedAt !== null && Date.now() - Date.parse(account.dailyClaimedAt) <= 2 * DAY_MS
    account.dailyStreak = keepsStreak ? (account.dailyStreak ?? 0) + 1 : 1
    account.bestStreak = Math.max(account.bestStreak ?? 0, account.dailyStreak)
    account.dailyClaimedAt = new Date().toISOString()
    recordTransaction(account, DAILY_REWARD, `Günlük giriş ödülü (${account.dailyStreak}. gün serisi)`)
    return buildWallet(state, account)
  })
}

export async function claimProfileReward(token: string): Promise<WalletSnapshot> {
  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    const handle = findActiveHandle(state, account)
    if (account.profileRewardClaimed) throw new AccountError(409, 'Bu ödül zaten alındı.')
    if (!isProfileComplete(handle.profile, handle.links)) {
      throw new AccountError(422, 'Önce avatar, biyografi ve en az bir bağlantı ekle.')
    }

    account.profileRewardClaimed = true
    recordTransaction(account, PROFILE_REWARD, 'Profil tamamlama ödülü')
    return buildWallet(state, account)
  })
}

// Clicking the invite link cannot be verified server-side, so this reward is granted once on claim.
export async function claimDiscordReward(token: string): Promise<WalletSnapshot> {
  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    if (!JUBBIO_INVITE_URL) throw new AccountError(503, 'Jubbio sunucu bağlantısı henüz ayarlanmadı.')
    if (account.discordRewardClaimed) throw new AccountError(409, 'Bu ödül zaten alındı.')

    account.discordRewardClaimed = true
    recordTransaction(account, DISCORD_REWARD, 'Jubbio sunucu katılım ödülü')
    return buildWallet(state, account)
  })
}

export async function claimShareReward(token: string): Promise<WalletSnapshot> {
  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    if (sharedTodayNextAt(account.shareClaimedAt)) {
      throw new AccountError(409, 'Bugünkü paylaşım ödülünü zaten aldın.')
    }

    account.shareClaimedAt = new Date().toISOString()
    recordTransaction(account, SHARE_REWARD, 'Profil paylaşım ödülü')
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
        `Fiyat ${minimum.toLocaleString('tr-TR')} ile ${MAX_LISTING_PRICE.toLocaleString('tr-TR')} Jeton arasında olmalı.`,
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
    if (!handle || handle.listedPrice === null) throw new AccountError(404, 'Bu isim satışta değil.')
    if (handle.ownerId === buyer.id) throw new AccountError(422, 'Kendi ismini satın alamazsın.')

    const price = handle.listedPrice
    const seller = lookupAccount(state, handle.ownerId)
    if (!seller) throw new AccountError(409, 'Satıcının hesabı bulunamadı.')
    if (buyer.coins < price) throw new AccountError(402, 'Yeterli Jeton yok.')

    handle.ownerId = buyer.id
    handle.listedPrice = null
    recordTransaction(buyer, -price, `İsim satın alındı: @${username}`)
    recordTransaction(seller, price, `İsim satıldı: @${username}`)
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
