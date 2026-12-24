import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { NextRequest } from 'next/server'
import { AccountError } from '@/lib/server/accounts'

export const ADMIN_COOKIE = 'feroxa_owner_session'
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60

const DEFAULT_ADMIN_CODE = 'feroxa2627badgevermedev'
const MAX_FAILURES = 6
const FAILURE_WINDOW_MS = 10 * 60 * 1000

const failures = new Map<string, { count: number; firstAt: number }>()

type SessionPayload = {
  role: 'owner'
  expiresAt: number
  nonce: string
}

function accessCode(): string {
  return process.env.ADMIN_ACCESS_CODE || process.env.DEV_PANEL_PASSWORD || DEFAULT_ADMIN_CODE
}

function sessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || `feroxa-owner-session:${accessCode()}`
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value).digest()
}

function safeEqualText(left: string, right: string): boolean {
  return timingSafeEqual(sha256(left), sha256(right))
}

function sign(payload: string): string {
  return createHmac('sha256', sessionSecret()).update(payload).digest('base64url')
}

function clientKey(request: NextRequest): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
}

export function createAdminSessionToken(now = Date.now()): string {
  const payload: SessionPayload = {
    role: 'owner',
    expiresAt: now + SESSION_MAX_AGE_SECONDS * 1000,
    nonce: randomBytes(12).toString('base64url'),
  }
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${encodedPayload}.${sign(encodedPayload)}`
}

export function verifyAdminSessionToken(token: string | null | undefined, now = Date.now()): boolean {
  if (!token) return false
  const parts = token.split('.')
  if (parts.length !== 2) return false
  const [encodedPayload, signature] = parts
  if (!encodedPayload || !signature || !safeEqualText(signature, sign(encodedPayload))) return false

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as Partial<SessionPayload>
    return payload.role === 'owner' && typeof payload.expiresAt === 'number' && payload.expiresAt > now
  } catch {
    return false
  }
}

export function isOwnerRequest(request: NextRequest): boolean {
  return verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE)?.value)
}

export function assertOwnerRequest(request: NextRequest): void {
  if (!isOwnerRequest(request)) {
    throw new AccountError(401, 'Yönetici oturumu gerekli. Lütfen tekrar giriş yap.')
  }
}

export function assertAdminCode(code: string, request: NextRequest): void {
  const key = clientKey(request)
  const now = Date.now()
  const existing = failures.get(key)
  if (existing && now - existing.firstAt > FAILURE_WINDOW_MS) failures.delete(key)

  const current = failures.get(key)
  if (current && current.count >= MAX_FAILURES) {
    throw new AccountError(429, 'Çok fazla hatalı deneme. Birkaç dakika sonra tekrar dene.')
  }

  if (!code || !safeEqualText(code, accessCode())) {
    failures.set(key, { count: (current?.count ?? 0) + 1, firstAt: current?.firstAt ?? now })
    throw new AccountError(401, 'Erişim kodu hatalı.')
  }

  failures.delete(key)
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  }
}
