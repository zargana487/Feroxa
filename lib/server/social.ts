import { AccountError, findAccountByToken, requireAccountByToken } from '@/lib/server/accounts'
import {
  lookupAccount,
  lookupHandle,
  mutateState,
  readState,
  type Account,
  type StoreState,
} from '@/lib/server/profile-store'
import type { FriendsOverview, FriendState, PersonSummary, ProfileSocial } from '@/lib/types'

const MAX_FRIENDS = 500
const MAX_PENDING = 100

function without(list: string[] | undefined, id: string): string[] {
  return (list ?? []).filter((item) => item !== id)
}

function friendStateBetween(viewer: Account | undefined, owner: Account): FriendState {
  if (!viewer) return 'none'
  if (viewer.id === owner.id) return 'self'
  if ((viewer.friends ?? []).includes(owner.id)) return 'friends'
  if ((viewer.sentRequests ?? []).includes(owner.id)) return 'sent'
  if ((viewer.friendRequests ?? []).includes(owner.id)) return 'received'
  return 'none'
}

export async function getProfileSocial(username: string, token: string | null): Promise<ProfileSocial | null> {
  const state = await readState()
  const handle = lookupHandle(state, username)
  if (!handle) return null

  const owner = lookupAccount(state, handle.ownerId)
  const viewer = token ? findAccountByToken(state, token) : undefined
  return {
    likeCount: handle.likes?.length ?? 0,
    liked: viewer ? (handle.likes ?? []).includes(viewer.id) : false,
    friendCount: owner?.friends?.length ?? 0,
    friendState: owner ? friendStateBetween(viewer, owner) : 'none',
    signedIn: Boolean(viewer),
  }
}

function summarize(state: StoreState, accountId: string): PersonSummary | null {
  const account = lookupAccount(state, accountId)
  if (!account) return null
  const handle = lookupHandle(state, account.activeUsername)
  if (!handle) return null
  return {
    accountId: account.id,
    username: handle.username,
    displayName: handle.profile.display_name,
    avatarUrl: handle.profile.avatar_url,
  }
}

function summarizeAll(state: StoreState, ids: string[] | undefined): PersonSummary[] {
  return (ids ?? []).flatMap((id) => {
    const person = summarize(state, id)
    return person ? [person] : []
  })
}

export async function getFriendsOverview(token: string): Promise<FriendsOverview> {
  const state = await readState()
  const account = requireAccountByToken(state, token)
  return {
    friends: summarizeAll(state, account.friends),
    incoming: summarizeAll(state, account.friendRequests),
    sent: summarizeAll(state, account.sentRequests),
  }
}

export async function toggleLike(token: string, username: string): Promise<ProfileSocial> {
  const result = await mutateState((state) => {
    const account = requireAccountByToken(state, token)
    const handle = lookupHandle(state, username)
    if (!handle) throw new AccountError(404, 'Profile not found.')
    if (handle.ownerId === account.id) throw new AccountError(422, 'You cannot like your own profile.')

    const likes = handle.likes ?? []
    handle.likes = likes.includes(account.id) ? likes.filter((id) => id !== account.id) : [...likes, account.id]
    return username
  })
  const social = await getProfileSocial(result, token)
  if (!social) throw new AccountError(404, 'Profile not found.')
  return social
}

export async function sendFriendRequest(token: string, username: string): Promise<ProfileSocial> {
  await mutateState((state) => {
    const account = requireAccountByToken(state, token)
    const handle = lookupHandle(state, username)
    const target = handle ? lookupAccount(state, handle.ownerId) : undefined
    if (!target) throw new AccountError(404, 'Profile not found.')
    if (target.id === account.id) throw new AccountError(422, 'You cannot send a friend request to yourself.')
    if ((account.friends ?? []).includes(target.id)) throw new AccountError(409, 'You are already friends.')
    if ((account.sentRequests ?? []).includes(target.id)) throw new AccountError(409, 'A request has already been sent.')

    // Karşı taraf bize zaten istek göndermişse otomatik kabul edilir.
    if ((account.friendRequests ?? []).includes(target.id)) {
      account.friendRequests = without(account.friendRequests, target.id)
      target.sentRequests = without(target.sentRequests, account.id)
      account.friends = [...(account.friends ?? []), target.id]
      target.friends = [...(target.friends ?? []), account.id]
      return
    }

    if ((account.friends ?? []).length >= MAX_FRIENDS) throw new AccountError(422, 'Your friends list is full.')
    if ((target.friendRequests ?? []).length >= MAX_PENDING) {
      throw new AccountError(422, 'This user has too many pending requests.')
    }
    account.sentRequests = [...(account.sentRequests ?? []), target.id]
    target.friendRequests = [...(target.friendRequests ?? []), account.id]
  })
  const social = await getProfileSocial(username, token)
  if (!social) throw new AccountError(404, 'Profile not found.')
  return social
}

export async function respondToRequest(token: string, accountId: string, accept: boolean): Promise<FriendsOverview> {
  await mutateState((state) => {
    const account = requireAccountByToken(state, token)
    const other = lookupAccount(state, accountId)
    if (!other || !(account.friendRequests ?? []).includes(other.id)) {
      throw new AccountError(404, 'This request no longer exists.')
    }
    account.friendRequests = without(account.friendRequests, other.id)
    other.sentRequests = without(other.sentRequests, account.id)
    if (accept) {
      account.friends = [...without(account.friends, other.id), other.id]
      other.friends = [...without(other.friends, account.id), account.id]
    }
  })
  return getFriendsOverview(token)
}

export async function cancelOrRemove(token: string, accountId: string): Promise<FriendsOverview> {
  await mutateState((state) => {
    const account = requireAccountByToken(state, token)
    const other = lookupAccount(state, accountId)
    if (!other) throw new AccountError(404, 'User not found.')
    account.friends = without(account.friends, other.id)
    other.friends = without(other.friends, account.id)
    account.sentRequests = without(account.sentRequests, other.id)
    other.friendRequests = without(other.friendRequests, account.id)
  })
  return getFriendsOverview(token)
}
