import { NextResponse, type NextRequest } from 'next/server'
import { AccountError } from '@/lib/server/accounts'

export function bearerToken(request: NextRequest): string | null {
  const match = /^Bearer\s+(\S+)$/.exec(request.headers.get('authorization') ?? '')
  return match ? match[1] : null
}

// Reverse proxies (Vercel included) put the original client address first in x-forwarded-for.
export function clientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || request.headers.get('x-real-ip') || null
}

export function unauthorized(): NextResponse {
  return NextResponse.json({ error: 'Session not found. Please sign in again.' }, { status: 401 })
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof AccountError) {
    return NextResponse.json({ error: error.message, fieldErrors: error.fieldErrors }, { status: error.status })
  }
  console.error('Request failed:', error)
  return NextResponse.json({ error: 'An unexpected error occurred.' }, { status: 500 })
}

export function readNumber(source: unknown, key: string): number {
  if (typeof source !== 'object' || source === null) return Number.NaN
  const value = (source as Record<string, unknown>)[key]
  return typeof value === 'number' ? value : Number.NaN
}
