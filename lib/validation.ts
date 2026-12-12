export const USERNAME_MIN_LENGTH = 2
export const USERNAME_MAX_LENGTH = 17
export const PASSWORD_MIN_LENGTH = 8
export const EMAIL_MAX_LENGTH = 254
export const DISPLAY_NAME_MAX_LENGTH = 40
export const BIO_MAX_LENGTH = 160
export const LOCATION_MAX_LENGTH = 40
export const OVERLAY_TEXT_MAX_LENGTH = 40
export const SONG_TITLE_MAX_LENGTH = 60
export const URL_MAX_LENGTH = 1000

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_.]*$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Only names that collide with real routes; other names are free so /admin-style profiles work.
const RESERVED_USERNAMES = new Set([
  'api',
  'auth',
  'dashboard',
  'login',
  'register',
  'market',
  'kesfet',
  'gorevler',
  'feroxy',
  'oyunlar',
  'dev-panel',
  'manifest.webmanifest',
  'sw.js',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
  'icon.svg',
  'apple-icon.png',
])

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase()
}

export function validateUsername(value: string): string | null {
  if (value.length < USERNAME_MIN_LENGTH || value.length > USERNAME_MAX_LENGTH) {
    return `Username must be between ${USERNAME_MIN_LENGTH} and ${USERNAME_MAX_LENGTH} characters.`
  }
  if (!USERNAME_PATTERN.test(value)) {
    return 'Start with a letter or number. Use only letters, numbers, underscores (_) and dots (.).'
  }
  if (RESERVED_USERNAMES.has(value)) {
    return 'This username is reserved.'
  }
  return null
}

export function validateEmail(value: string): string | null {
  if (!value) {
    return 'Enter your email address.'
  }
  if (value.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(value)) {
    return 'Enter a valid email address, e.g. name@example.com.'
  }
  return null
}

export function validatePassword(value: string): string | null {
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Use at least ${PASSWORD_MIN_LENGTH} characters.`
  }
  return null
}

export function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

export function isMp3Url(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.pathname.toLowerCase().endsWith('.mp3')
  } catch {
    return false
  }
}
