import { isBackgroundPresetId } from '@/lib/backgrounds'
import { DEFAULT_OVERLAY_TEXT } from '@/lib/profile-defaults'
import { isAnimatedMedia } from '@/lib/media'
import { getSocialPlatform, normalizeSocialUrl, type SocialPlatformId } from '@/lib/social-platforms'
import {
  type AccountSnapshot,
  type AuthFormState,
  type BackgroundKind,
  type SaveState,
  type SocialLink,
} from '@/lib/types'
import {
  BIO_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  LOCATION_MAX_LENGTH,
  OVERLAY_TEXT_MAX_LENGTH,
  SONG_TITLE_MAX_LENGTH,
  URL_MAX_LENGTH,
  isHttpsUrl,
  isMp3Url,
} from '@/lib/validation'
import type { CustomEffect } from '@/lib/effects'
import type { BadgeId } from '@/lib/types'

export type { AccountSnapshot } from '@/lib/types'

const SESSION_KEY = 'feroxabot_v1_session'
const CACHE_KEY = 'feroxabot_v1_users'
// Keys written by the first release. They are copied to the versioned keys on first read and never deleted here.
const LEGACY_SESSION_KEY = 'feroxa-bot:session'
const LEGACY_CACHE_KEY = 'feroxa-bot:profiles'
const PROFILES_API = '/api/profiles'
const USERNAME_API = '/api/username-available'
const SAVED_MESSAGE = 'Saved.'
const SAVE_ERROR_MESSAGE = 'Please check the fields.'
const STORAGE_FULL_MESSAGE = 'Browser storage is full. Try a smaller image.'
const SESSION_MISSING_MESSAGE = 'Session not found. Please sign in again.'
const NETWORK_ERROR_MESSAGE = 'Could not reach the server. Try again.'
const UNKNOWN_ERROR_MESSAGE = 'Something went wrong. Try again.'
const IMAGE_SOURCE_MESSAGE = 'Enter a valid https image link or upload an image.'

type FieldErrors = Record<string, string>
type AuthFieldErrors = NonNullable<NonNullable<AuthFormState>['fieldErrors']>
type ApiBody<T> = T & { error?: string; fieldErrors?: Record<string, string> }
type AccountCache = Record<string, AccountSnapshot>
type Session = { token: string; username: string }

export type AuthResult = { ok: true } | { ok: false; state: NonNullable<AuthFormState> }

export type ProfileDetailsInput = {
  avatar_url: string
  display_name: string
  location: string
  bio: string
  overlay_text: string
}

export type BackgroundInput = {
  kind: BackgroundKind
  preset: string
  image_url: string
}

export type MusicInput = {
  song_url: string
  song_title: string
}

export type RegisterInput = {
  email: string
  username: string
  password: string
  confirmPassword: string
}

export type LoginInput = {
  email: string
  password: string
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJsonStorage(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function readSession(): Session | null {
  return readJsonStorage<Session | null>(SESSION_KEY, null) ?? readJsonStorage<Session | null>(LEGACY_SESSION_KEY, null)
}

function clearSession(): void {
  window.localStorage.removeItem(SESSION_KEY)
  window.localStorage.removeItem(LEGACY_SESSION_KEY)
}

function readCache(): AccountCache {
  return { ...readJsonStorage<AccountCache>(LEGACY_CACHE_KEY, {}), ...readJsonStorage<AccountCache>(CACHE_KEY, {}) }
}

function getCachedAccount(username: string): AccountSnapshot | null {
  return readCache()[username] ?? null
}

function cacheAccount(account: AccountSnapshot): void {
  const cache = readCache()
  cache[account.profile.username] = account
  writeJsonStorage(CACHE_KEY, cache)
}

function startSession(session: Session, account: AccountSnapshot): void {
  cacheAccount(account)
  writeJsonStorage(SESSION_KEY, session)
}

async function sendToApi<T>(method: 'POST' | 'PUT', body: unknown, token?: string) {
  const response = await fetch(PROFILES_API, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  })
  const data = (await response.json().catch(() => ({}))) as ApiBody<T>
  return { ok: response.ok, data }
}

function authFailure(
  data: ApiBody<unknown>,
  submitted: { email: string; username?: string },
): AuthResult {
  return {
    ok: false,
    state: {
      error: data.error ?? UNKNOWN_ERROR_MESSAGE,
      fieldErrors: data.fieldErrors as AuthFieldErrors | undefined,
      ...submitted,
    },
  }
}

export function signOut(): void {
  clearSession()
}

export function getSessionToken(): string | null {
  return readSession()?.token ?? null
}

export function getSessionAccount(): AccountSnapshot | null {
  const session = readSession()
  return session ? getCachedAccount(session.username) : null
}

export async function loadOwnAccount(): Promise<AccountSnapshot | null> {
  const session = readSession()
  if (!session) return null

  try {
    const response = await fetch(PROFILES_API, {
      headers: { Authorization: `Bearer ${session.token}` },
      cache: 'no-store',
    })
    if (response.status === 401) {
      clearSession()
      return null
    }
    if (!response.ok) return getCachedAccount(session.username)

    const { account } = (await response.json()) as { account: AccountSnapshot }
    cacheAccount(account)
    return account
  } catch {
    return getCachedAccount(session.username)
  }
}

export async function fetchPublicProfile(username: string): Promise<AccountSnapshot | null> {
  try {
    const token = getSessionToken()
    const response = await fetch(`${PROFILES_API}?username=${encodeURIComponent(username)}&view=1`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store',
    })
    if (response.ok) {
      const { account } = (await response.json()) as { account: AccountSnapshot }
      cacheAccount(account)
      return account
    }
  } catch {
    // Server unreachable: fall back to the copy saved in this browser below.
  }
  return getCachedAccount(username)
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const response = await fetch(`${USERNAME_API}?username=${encodeURIComponent(username)}`, { cache: 'no-store' })
  if (!response.ok) throw new Error('Could not check availability.')

  const { available } = (await response.json()) as { available: boolean }
  return available
}

// Invite links look like /register?ref=<username>; the server credits that inviter once the account exists.
function readReferrer(): string {
  return new URLSearchParams(window.location.search).get('ref') ?? ''
}

export async function registerAccount(input: RegisterInput): Promise<AuthResult> {
  const submitted = { email: input.email, username: input.username }
  try {
    const { ok, data } = await sendToApi<{ token: string; account: AccountSnapshot }>('POST', {
      action: 'register',
      email: input.email,
      username: input.username,
      password: input.password,
      confirmPassword: input.confirmPassword,
      ref: readReferrer(),
    })
    if (!ok || !data.token || !data.account) return authFailure(data, submitted)

    startSession({ token: data.token, username: data.account.profile.username }, data.account)
    return { ok: true }
  } catch {
    return { ok: false, state: { error: NETWORK_ERROR_MESSAGE, ...submitted } }
  }
}

export async function signIn(input: LoginInput): Promise<AuthResult> {
  const submitted = { email: input.email }
  try {
    const { ok, data } = await sendToApi<{ token: string; account: AccountSnapshot }>('POST', {
      action: 'login',
      email: input.email,
      password: input.password,
    })
    if (!ok || !data.token || !data.account) return authFailure(data, submitted)

    startSession({ token: data.token, username: data.account.profile.username }, data.account)
    return { ok: true }
  } catch {
    return { ok: false, state: { error: NETWORK_ERROR_MESSAGE, ...submitted } }
  }
}

async function pushAccount(account: AccountSnapshot): Promise<SaveState> {
  const session = readSession()
  if (!session) return { status: 'error', message: SESSION_MISSING_MESSAGE }

  try {
    const { ok, data } = await sendToApi<{ account: AccountSnapshot }>(
      'PUT',
      { profile: account.profile, links: account.links },
      session.token,
    )
    if (!ok) {
      return { status: 'error', message: data.error ?? UNKNOWN_ERROR_MESSAGE, fieldErrors: data.fieldErrors }
    }
    if (data.account) cacheAccount(data.account)
    return { status: 'saved', message: SAVED_MESSAGE }
  } catch {
    return { status: 'error', message: NETWORK_ERROR_MESSAGE }
  }
}

// A save counts only after the server accepts it, so the profile page and the panel never disagree.
async function saveAccount(profileId: string, update: (account: AccountSnapshot) => void): Promise<SaveState> {
  const cache = readCache()
  const entry = Object.entries(cache).find(([, candidate]) => candidate.profile.id === profileId)
  if (!entry) return { status: 'error', message: SESSION_MISSING_MESSAGE }

  const [key, account] = entry
  const previous = structuredClone(account)
  update(account)
  if (!writeJsonStorage(CACHE_KEY, cache)) return { status: 'error', message: STORAGE_FULL_MESSAGE }

  const result = await pushAccount(account)
  if (result.status === 'error') writeJsonStorage(CACHE_KEY, { ...cache, [key]: previous })
  return result
}

export async function saveProfileDetails(profileId: string, input: ProfileDetailsInput): Promise<SaveState> {
  const avatarUrl = input.avatar_url.trim()
  const displayName = input.display_name.trim()
  const location = input.location.trim()
  const bio = input.bio.trim()
  const overlayText = input.overlay_text.trim() || DEFAULT_OVERLAY_TEXT
  const fieldErrors: FieldErrors = {}

  if (avatarUrl && !isImageSource(avatarUrl)) fieldErrors.avatar_url = IMAGE_SOURCE_MESSAGE
  if (avatarUrl && isImageSource(avatarUrl) && needsFeroxy(profileId, avatarUrl, 'avatar')) {
    fieldErrors.avatar_url = ANIMATED_MEDIA_MESSAGE
  }
  if (!displayName) fieldErrors.display_name = 'Display name cannot be empty.'
  withLengthCheck(fieldErrors, 'display_name', displayName, DISPLAY_NAME_MAX_LENGTH)
  withLengthCheck(fieldErrors, 'location', location, LOCATION_MAX_LENGTH)
  withLengthCheck(fieldErrors, 'bio', bio, BIO_MAX_LENGTH)
  withLengthCheck(fieldErrors, 'overlay_text', overlayText, OVERLAY_TEXT_MAX_LENGTH)

  if (Object.keys(fieldErrors).length > 0) {
    return { status: 'error', message: SAVE_ERROR_MESSAGE, fieldErrors }
  }

  return saveAccount(profileId, (account) => {
    account.profile = {
      ...account.profile,
      avatar_url: avatarUrl || null,
      display_name: displayName,
      location,
      bio,
      overlay_text: overlayText,
    }
  })
}

export async function saveBackground(profileId: string, input: BackgroundInput): Promise<SaveState> {
  if (input.kind === 'preset') {
    const preset = input.preset
    if (!isBackgroundPresetId(preset)) {
      return { status: 'error', message: 'Choose a background.' }
    }
    return saveAccount(profileId, (account) => {
      account.profile = { ...account.profile, background_kind: 'preset', background_value: preset }
    })
  }

  const imageUrl = input.image_url.trim()
  if (!imageUrl || !isImageSource(imageUrl)) {
    return { status: 'error', message: SAVE_ERROR_MESSAGE, fieldErrors: { image_url: IMAGE_SOURCE_MESSAGE } }
  }
  if (needsFeroxy(profileId, imageUrl, 'background')) {
    return { status: 'error', message: SAVE_ERROR_MESSAGE, fieldErrors: { image_url: ANIMATED_MEDIA_MESSAGE } }
  }

  return saveAccount(profileId, (account) => {
    account.profile = { ...account.profile, background_kind: 'image', background_value: imageUrl }
  })
}

export async function saveMusic(profileId: string, input: MusicInput): Promise<SaveState> {
  const songUrl = input.song_url.trim()
  const songTitle = input.song_title.trim()
  const fieldErrors: FieldErrors = {}

  if (songUrl && !isMp3Url(songUrl)) fieldErrors.song_url = 'Enter a direct https .mp3 link.'
  withLengthCheck(fieldErrors, 'song_title', songTitle, SONG_TITLE_MAX_LENGTH)

  if (Object.keys(fieldErrors).length > 0) {
    return { status: 'error', message: SAVE_ERROR_MESSAGE, fieldErrors }
  }

  return saveAccount(profileId, (account) => {
    account.profile = {
      ...account.profile,
      song_url: songUrl || null,
      song_title: songUrl && songTitle ? songTitle : null,
    }
  })
}

export async function saveCustomEffect(profileId: string, effect: CustomEffect): Promise<SaveState> {
  return saveAccount(profileId, (account) => {
    account.profile = { ...account.profile, custom_effect: effect }
  })
}

export async function saveBadgeVisibility(profileId: string, hiddenBadges: BadgeId[]): Promise<SaveState> {
  return saveAccount(profileId, (account) => {
    account.profile = { ...account.profile, hidden_badges: hiddenBadges }
  })
}

export async function saveSocialLinks(
  profileId: string,
  rows: { platform: SocialPlatformId; url: string }[],
): Promise<SaveState> {
  const fieldErrors: FieldErrors = {}
  const links: SocialLink[] = []

  for (const row of rows) {
    // Jubbio için kullanıcı adı yazmak yeterli; bağlantı otomatik https://jubbio.net/... olur.
    const url = normalizeSocialUrl(row.platform, row.url)
    if (!url || !getSocialPlatform(row.platform)) continue

    if (!isHttpsUrl(url)) {
      fieldErrors[`social_${row.platform}`] = 'Enter a valid https link or username.'
      continue
    }
    links.push({ platform: row.platform, url })
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { status: 'error', message: SAVE_ERROR_MESSAGE, fieldErrors }
  }

  return saveAccount(profileId, (account) => {
    account.links = links
  })
}

const ANIMATED_MEDIA_MESSAGE = 'Animated GIFs and videos require an active Feroxy membership. See /feroxy.'

// Yeni (değişen) hareketli görsel için Feroxy gerekir; önceden kaydedilmiş olanlar korunur.
function needsFeroxy(profileId: string, value: string, field: 'avatar' | 'background'): boolean {
  if (!isAnimatedMedia(value)) return false
  const account = Object.values(readCache()).find((candidate) => candidate.profile.id === profileId)
  if (!account) return false
  const current = field === 'avatar' ? account.profile.avatar_url : account.profile.background_value
  if (current === value) return false
  return !(account.feroxyActive ?? account.wallet?.feroxy?.active ?? false)
}

function withLengthCheck(fieldErrors: FieldErrors, key: string, value: string, max: number): void {
  if (value.length > max) fieldErrors[key] = `Use at most ${max} characters.`
}

function isImageSource(value: string): boolean {
  if (value.startsWith('data:image/')) return true
  return value.length <= URL_MAX_LENGTH && isHttpsUrl(value)
}
