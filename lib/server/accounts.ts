import { createHmac, pbkdf2Sync, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { isBackgroundPresetId } from '@/lib/backgrounds'
import {
  computeBadges,
  DAY_MS,
  INVITE_REWARD,
  isProfileComplete,
  VIEW_MILESTONES,
  nextAvailableAt,
  sharedTodayNextAt,
  SHORT_HANDLE_MAX_LENGTH,
  START_COINS,
} from '@/lib/economy'
import { computeFeroxyStatus, type FeroxyStatus } from '@/lib/feroxy'
import { parseCustomEffect, visibleEffect, type CustomEffect } from '@/lib/effects'
import { isAnimatedMedia } from '@/lib/media'
import { createDefaultProfile, DEFAULT_OVERLAY_TEXT } from '@/lib/profile-defaults'
import { getSocialPlatform, normalizeSocialUrl, type SocialPlatformId } from '@/lib/social-platforms'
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
import { buildWrappedStats } from '@/lib/server/wrapped'
import type { AccountSnapshot, BackgroundKind, BadgeId, Profile, SocialLink, TaskStatus, WalletSnapshot } from '@/lib/types'
import {
  BIO_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  LOCATION_MAX_LENGTH,
  OVERLAY_TEXT_MAX_LENGTH,
  SONG_TITLE_MAX_LENGTH,
  URL_MAX_LENGTH,
  isHttpsUrl,
  isMp3Url,
  normalizeUsername,
  validateEmail,
  validatePassword,
  validateUsername,
} from '@/lib/validation'

const MAX_DATA_IMAGE_LENGTH = 700_000
const PASSWORD_ITERATIONS = 150_000
const PASSWORD_KEY_LENGTH = 32
const INVALID_FORM_MESSAGE = 'Please check your details.'
const INVALID_LOGIN_MESSAGE = 'Email or password is incorrect.'
const SESSION_EXPIRED_MESSAGE = 'Session not found. Please sign in again.'
const PASSWORD_MISMATCH_MESSAGE = 'Passwords do not match.'
const DISPLAY_NAME_REQUIRED_MESSAGE = 'Display name cannot be empty.'
const IMAGE_SOURCE_MESSAGE = 'Enter a valid https image link or upload an image.'
const BACKGROUND_MESSAGE = 'Choose a background.'
const SONG_URL_MESSAGE = 'Enter a direct https .mp3 link.'
const SOCIAL_URL_MESSAGE = 'Enter a valid https link or username.'
const UNKNOWN_PLATFORM_MESSAGE = 'There is an unknown link type.'

type FieldErrors = Record<string, string>

type ProfileInput = Pick<
  Profile,
  | 'display_name'
  | 'bio'
  | 'location'
  | 'avatar_url'
  | 'background_kind'
  | 'background_value'
  | 'overlay_text'
  | 'song_url'
  | 'song_title'
  | 'custom_effect'
  | 'hidden_badges'
>

export class AccountError extends Error {
  readonly status: number
  readonly fieldErrors?: FieldErrors

  constructor(status: number, message: string, fieldErrors?: FieldErrors) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readRecord(source: unknown, key: string): unknown {
  return isRecord(source) ? source[key] : undefined
}

export function readField(source: unknown, key: string): string {
  const value = readRecord(source, key)
  return typeof value === 'string' ? value : ''
}

export function createToken(): string {
  return randomBytes(32).toString('base64url')
}

export function createSalt(): string {
  return randomBytes(16).toString('base64')
}

export function hashPassword(password: string, salt: string): string {
  return pbkdf2Sync(password, salt, PASSWORD_ITERATIONS, PASSWORD_KEY_LENGTH, 'sha256').toString('base64')
}

function passwordMatches(password: string, account: Account): boolean {
  const attempt = Buffer.from(hashPassword(password, account.passwordSalt))
  const stored = Buffer.from(account.passwordHash)
  return attempt.length === stored.length && timingSafeEqual(attempt, stored)
}

export function findAccountByEmail(state: StoreState, email: string): Account | undefined {
  return Object.values(state.accounts).find((account) => account.email === email)
}

export function findAccountByToken(state: StoreState, token: string): Account | undefined {
  return Object.values(state.accounts).find((account) => account.token === token)
}

export function requireAccountByToken(state: StoreState, token: string): Account {
  const account = findAccountByToken(state, token)
  if (!account) throw new AccountError(401, SESSION_EXPIRED_MESSAGE)
  return account
}

export function findActiveHandle(state: StoreState, account: Account): Handle {
  const handle = lookupHandle(state, account.activeUsername)
  if (!handle) throw new Error(`Account ${account.id} has no active handle.`)
  return handle
}

export function ownedHandles(state: StoreState, account: Account): Handle[] {
  return Object.values(state.handles).filter((handle) => handle.ownerId === account.id)
}

export function accountFeroxy(account: Account, now = Date.now()): FeroxyStatus {
  return computeFeroxyStatus(
    {
      feroxyStartDate: account.feroxyStartDate,
      feroxyUntil: account.feroxyUntil,
      manualTier: account.manualTier,
    },
    now,
  )
}

export function accountBadges(state: StoreState, account: Account): BadgeId[] {
  const owned = ownedHandles(state, account)
  return computeBadges({
    coins: account.coins,
    joinOrder: account.joinOrder ?? 0,
    ownedHandleCount: owned.length,
    ownsShortHandle: owned.some((handle) => handle.username.length <= SHORT_HANDLE_MAX_LENGTH),
    bestStreak: Math.max(account.bestStreak ?? 0, account.dailyStreak ?? 0),
    maxGameWin: account.maxGameWin ?? 0,
    feroxy: accountFeroxy(account),
    granted: account.grantedBadges ?? [],
    revoked: account.revokedBadges ?? [],
  })
}

function buildTaskStatus(account: Account, handle: Handle): TaskStatus {
  return {
    dailyNextAt: nextAvailableAt(account.dailyClaimedAt, DAY_MS),
    shareNextAt: sharedTodayNextAt(account.shareClaimedAt),
    profileComplete: isProfileComplete(handle.profile, handle.links),
    profileRewardClaimed: account.profileRewardClaimed,
    discordRewardClaimed: account.discordRewardClaimed,
    uniqueViews: handle.viewerHashes?.length ?? 0,
    paidViewMilestones: handle.paidViewMilestones ?? [],
    invitedCount: account.invitedCount ?? 0,
    invitedCoins: account.invitedCoins ?? 0,
  }
}

export function buildWallet(state: StoreState, account: Account): WalletSnapshot {
  const handle = findActiveHandle(state, account)
  return {
    coins: account.coins,
    badges: accountBadges(state, account),
    handles: ownedHandles(state, account).map((owned) => ({
      username: owned.username,
      listedPrice: owned.listedPrice,
      isActive: owned.username === account.activeUsername,
    })),
    tasks: buildTaskStatus(account, handle),
    transactions: account.transactions,
    feroxy: accountFeroxy(account),
    dailyStreak: currentStreak(account),
  }
}

// Günlük ödül 24 saatte bir alınır; 48 saati aşarsa seri sıfırlanır.
export function currentStreak(account: Account, now = Date.now()): number {
  if (!account.dailyClaimedAt) return 0
  return now - Date.parse(account.dailyClaimedAt) <= 2 * DAY_MS ? (account.dailyStreak ?? 0) : 0
}

export function buildAccountSnapshot(state: StoreState, account: Account): AccountSnapshot {
  const handle = findActiveHandle(state, account)
  return {
    profile: handle.profile,
    links: handle.links,
    badges: accountBadges(state, account),
    wallet: buildWallet(state, account),
    feroxyActive: accountFeroxy(account).active,
    wrapped: buildWrappedStats(state, handle, accountFeroxy(account).active),
  }
}

function buildPublicSnapshot(state: StoreState, handle: Handle): AccountSnapshot {
  const owner = lookupAccount(state, handle.ownerId)
  const feroxyActive = owner ? accountFeroxy(owner).active : false
  return {
    // Görünüm özellikleri yalnızca aktif Feroxy üyeliği olan sahiplerde herkese gösterilir.
    profile: {
      ...handle.profile,
      style: feroxyActive ? handle.profile.style : null,
      effect: visibleEffect(handle.profile.effect, feroxyActive),
    },
    links: handle.links,
    badges: owner
      ? accountBadges(state, owner).filter((badge) => !(handle.profile.hidden_badges ?? []).includes(badge))
      : [],
    feroxyActive,
  }
}

// Only a keyed hash of the client address is stored, never the address itself.
export function hashAddress(address: string | null): string | null {
  if (!address) return null
  const secret = process.env.VIEWER_HASH_SECRET || 'feroxabot-viewer-dedupe'
  return createHmac('sha256', secret).update(address).digest('base64url')
}

function checkLength(fieldErrors: FieldErrors, key: string, value: string, max: number): void {
  if (value.length > max) fieldErrors[key] = `Use at most ${max} characters.`
}

function isImageSource(value: string): boolean {
  if (value.startsWith('data:image/')) return value.length <= MAX_DATA_IMAGE_LENGTH
  return value.length <= URL_MAX_LENGTH && isHttpsUrl(value)
}

function parseLinks(value: unknown, fieldErrors: FieldErrors): SocialLink[] {
  if (!Array.isArray(value)) return []

  const links: SocialLink[] = []
  for (const item of value) {
    const platform = readField(item, 'platform')
    const url = readField(item, 'url').trim()
    if (!url) continue

    if (!getSocialPlatform(platform)) {
      fieldErrors.links = UNKNOWN_PLATFORM_MESSAGE
      continue
    }
    // Jubbio için kullanıcı adı da kabul edilir; bağlantı her zaman https://jubbio.net/... olur.
    const normalized = normalizeSocialUrl(platform, url)
    if (!isHttpsUrl(normalized)) {
      fieldErrors[`social_${platform}`] = SOCIAL_URL_MESSAGE
      continue
    }
    links.push({ platform: platform as SocialPlatformId, url: normalized })
  }
  return links
}

const ANIMATED_MEDIA_MESSAGE = 'Animated GIFs and videos require an active Feroxy membership.'

type ProfileContext = {
  feroxyActive: boolean
  currentAvatar: string | null
  currentBackground: string
  currentCustomEffect: CustomEffect | null
  currentHiddenBadges: BadgeId[]
  ownedBadges: BadgeId[]
}

function parseProfileInput(body: unknown, context: ProfileContext): { profile: ProfileInput; links: SocialLink[] } {
  const fieldErrors: FieldErrors = {}
  const source = readRecord(body, 'profile')

  const displayName = readField(source, 'display_name').trim()
  const bio = readField(source, 'bio').trim()
  const location = readField(source, 'location').trim()
  const overlayText = readField(source, 'overlay_text').trim() || DEFAULT_OVERLAY_TEXT
  const avatarUrl = readField(source, 'avatar_url').trim()
  const backgroundKind: BackgroundKind = readField(source, 'background_kind') === 'image' ? 'image' : 'preset'
  const backgroundValue = readField(source, 'background_value').trim()
  const songUrl = readField(source, 'song_url').trim()
  const songTitle = readField(source, 'song_title').trim()

  if (!displayName) fieldErrors.display_name = DISPLAY_NAME_REQUIRED_MESSAGE
  checkLength(fieldErrors, 'display_name', displayName, DISPLAY_NAME_MAX_LENGTH)
  checkLength(fieldErrors, 'bio', bio, BIO_MAX_LENGTH)
  checkLength(fieldErrors, 'location', location, LOCATION_MAX_LENGTH)
  checkLength(fieldErrors, 'overlay_text', overlayText, OVERLAY_TEXT_MAX_LENGTH)
  checkLength(fieldErrors, 'song_title', songTitle, SONG_TITLE_MAX_LENGTH)

  if (avatarUrl && !isImageSource(avatarUrl)) fieldErrors.avatar_url = IMAGE_SOURCE_MESSAGE

  const backgroundIsValid =
    backgroundKind === 'image' ? isImageSource(backgroundValue) : isBackgroundPresetId(backgroundValue)
  if (!backgroundIsValid) {
    fieldErrors.background_value = backgroundKind === 'image' ? IMAGE_SOURCE_MESSAGE : BACKGROUND_MESSAGE
  }

  // Daha önce kaydedilmiş hareketli görseller korunur; yeni bir hareketli görsel için Feroxy gerekir.
  if (!context.feroxyActive) {
    if (avatarUrl && isAnimatedMedia(avatarUrl) && avatarUrl !== context.currentAvatar) {
      fieldErrors.avatar_url = ANIMATED_MEDIA_MESSAGE
    }
    if (
      backgroundKind === 'image' &&
      isAnimatedMedia(backgroundValue) &&
      backgroundValue !== context.currentBackground
    ) {
      fieldErrors.background_value = ANIMATED_MEDIA_MESSAGE
    }
  }

  if (songUrl && !isMp3Url(songUrl)) fieldErrors.song_url = SONG_URL_MESSAGE

  // Omitted creator fields keep their saved values; an explicit null clears the custom effect.
  const customEffectSource = readRecord(source, 'custom_effect')
  const customEffect =
    customEffectSource === undefined ? context.currentCustomEffect : parseCustomEffect(customEffectSource)
  if (customEffectSource !== undefined && customEffectSource !== null && customEffect === null) {
    fieldErrors.custom_effect = 'Invalid effect settings.'
  }

  // Only badges the account actually owns can be shown or hidden.
  const hiddenBadgesSource = readRecord(source, 'hidden_badges')
  const hiddenBadges = Array.isArray(hiddenBadgesSource)
    ? Array.from(
        new Set(
          hiddenBadgesSource.filter(
            (item): item is BadgeId => typeof item === 'string' && context.ownedBadges.includes(item as BadgeId),
          ),
        ),
      )
    : context.currentHiddenBadges

  const links = parseLinks(readRecord(body, 'links'), fieldErrors)

  if (Object.keys(fieldErrors).length > 0) {
    throw new AccountError(422, INVALID_FORM_MESSAGE, fieldErrors)
  }

  return {
    profile: {
      display_name: displayName,
      bio,
      location,
      avatar_url: avatarUrl || null,
      background_kind: backgroundKind,
      background_value: backgroundValue,
      overlay_text: overlayText,
      song_url: songUrl || null,
      song_title: songUrl && songTitle ? songTitle : null,
      custom_effect: customEffect,
      hidden_badges: hiddenBadges,
    },
    links,
  }
}

export async function getAccountByToken(token: string): Promise<AccountSnapshot | null> {
  const state = await readState()
  const account = findAccountByToken(state, token)
  return account ? buildAccountSnapshot(state, account) : null
}

export type PublicViewRequest = {
  countView: boolean
  viewerToken: string | null
  addressHash: string | null
}

export async function getPublicAccount(username: string, view: PublicViewRequest): Promise<AccountSnapshot | null> {
  if (!view.countView) {
    const state = await readState()
    const handle = lookupHandle(state, username)
    return handle ? buildPublicSnapshot(state, handle) : null
  }

  return mutateState((state) => {
    const handle = lookupHandle(state, username)
    if (!handle) return null

    // Owners never inflate their own profile by viewing it.
    const viewer = view.viewerToken ? findAccountByToken(state, view.viewerToken) : undefined
    const viewingOwnProfile = viewer?.id === handle.ownerId
    if (!viewingOwnProfile && view.addressHash) recordUniqueView(state, handle, view.addressHash)
    return buildPublicSnapshot(state, handle)
  })
}

// Each visitor address counts once per profile. Milestone rewards are paid to the handle owner on the first crossing.
function recordUniqueView(state: StoreState, handle: Handle, addressHash: string): void {
  const viewers = handle.viewerHashes ?? []
  if (viewers.includes(addressHash)) return

  viewers.push(addressHash)
  handle.viewerHashes = viewers
  handle.profile = { ...handle.profile, view_count: handle.profile.view_count + 1 }

  const owner = lookupAccount(state, handle.ownerId)
  if (!owner) return
  const paid = handle.paidViewMilestones ?? []
  handle.paidViewMilestones = paid
  for (const milestone of VIEW_MILESTONES) {
    if (viewers.length < milestone.views || paid.includes(milestone.views)) continue
    paid.push(milestone.views)
    recordTransaction(owner, milestone.reward, `Unique profile view milestone: ${milestone.views}`)
  }
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const state = await readState()
  return lookupHandle(state, username) === undefined
}

export async function registerAccount(
  body: unknown,
  addressHash: string | null,
): Promise<{ token: string; account: AccountSnapshot }> {
  const email = readField(body, 'email').trim().toLowerCase()
  const username = normalizeUsername(readField(body, 'username'))
  const password = readField(body, 'password')
  const confirmPassword = readField(body, 'confirmPassword')
  const referrerName = normalizeUsername(readField(body, 'ref'))

  return mutateState((state) => {
    const fieldErrors: FieldErrors = {}

    const usernameError = validateUsername(username)
    if (usernameError) fieldErrors.username = usernameError
    else if (lookupHandle(state, username)) fieldErrors.username = `@${username} is already taken.`

    const emailError = validateEmail(email)
    if (emailError) fieldErrors.email = emailError
    else if (findAccountByEmail(state, email)) fieldErrors.email = 'An account with this email already exists.'

    const passwordError = validatePassword(password)
    if (passwordError) fieldErrors.password = passwordError
    if (password !== confirmPassword) fieldErrors.confirmPassword = PASSWORD_MISMATCH_MESSAGE

    if (Object.keys(fieldErrors).length > 0) {
      throw new AccountError(422, INVALID_FORM_MESSAGE, fieldErrors)
    }

    const accountId = randomUUID()
    const passwordSalt = createSalt()
    const account: Account = {
      id: accountId,
      email,
      discordId: null,
      passwordHash: hashPassword(password, passwordSalt),
      passwordSalt,
      token: createToken(),
      activeUsername: username,
      coins: START_COINS,
      hasBoughtHandle: false,
      dailyClaimedAt: null,
      profileRewardClaimed: false,
      discordRewardClaimed: false,
      shareClaimedAt: null,
      transactions: [
        {
          id: randomUUID(),
          amount: START_COINS,
          label: 'Welcome bonus',
          createdAt: new Date().toISOString(),
        },
      ],
      joinOrder: Math.max(0, ...Object.values(state.accounts).map((item) => item.joinOrder ?? 0)) + 1,
      feroxyStartDate: null,
      feroxyUntil: null,
      feroxyPlan: null,
      manualTier: null,
      grantedBadges: [],
      revokedBadges: [],
      dailyStreak: 0,
      bestStreak: 0,
      maxGameWin: 0,
      friends: [],
      friendRequests: [],
      sentRequests: [],
      processedPayments: [],
      signupAddressHash: addressHash,
      referredBy: null,
      invitedCount: 0,
      invitedCoins: 0,
    }
    // A reward needs a verifiable address; a second signup from the same address earns the inviter nothing.
    const isFirstSignupFromAddress =
      addressHash !== null && !Object.values(state.accounts).some((item) => item.signupAddressHash === addressHash)
    state.accounts[accountId] = account

    const referrer = referrerName ? lookupHandle(state, referrerName) : undefined
    const inviter = referrer ? lookupAccount(state, referrer.ownerId) : undefined
    if (inviter && isFirstSignupFromAddress) {
      inviter.invitedCount = (inviter.invitedCount ?? 0) + 1
      inviter.invitedCoins = (inviter.invitedCoins ?? 0) + INVITE_REWARD
      recordTransaction(inviter, INVITE_REWARD, `Invite reward: @${username}`)
      account.referredBy = inviter.id
    }
    state.handles[username] = {
      username,
      ownerId: accountId,
      profile: createDefaultProfile(randomUUID(), username),
      links: [],
      listedPrice: null,
      likes: [],
    }
    return { token: account.token, account: buildAccountSnapshot(state, account) }
  })
}

export async function loginAccount(body: unknown): Promise<{ token: string; account: AccountSnapshot }> {
  const email = readField(body, 'email').trim().toLowerCase()
  const password = readField(body, 'password')

  return mutateState((state) => {
    const account = findAccountByEmail(state, email)
    if (!account || !passwordMatches(password, account)) {
      throw new AccountError(401, INVALID_LOGIN_MESSAGE)
    }

    account.token = createToken()
    return { token: account.token, account: buildAccountSnapshot(state, account) }
  })
}

export async function updateAccount(token: string, body: unknown): Promise<AccountSnapshot> {
  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    const handle = findActiveHandle(state, account)
    const input = parseProfileInput(body, {
      feroxyActive: accountFeroxy(account).active,
      currentAvatar: handle.profile.avatar_url,
      currentBackground: handle.profile.background_value,
      currentCustomEffect: handle.profile.custom_effect ?? null,
      currentHiddenBadges: handle.profile.hidden_badges ?? [],
      ownedBadges: accountBadges(state, account),
    })
    handle.profile = { ...handle.profile, ...input.profile }
    handle.links = input.links
    return buildAccountSnapshot(state, account)
  })
}
