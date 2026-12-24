import { NextResponse, type NextRequest } from 'next/server'
import { readField } from '@/lib/server/accounts'
import {
  ADMIN_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  adminCookieOptions,
  assertAdminCode,
  createAdminSessionToken,
  isOwnerRequest,
} from '@/lib/server/admin-auth'
import { errorResponse } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  return NextResponse.json({ owner: isOwnerRequest(request) })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null)
    assertAdminCode(readField(body, 'code'), request)

    const response = NextResponse.json({ owner: true })
    response.cookies.set({
      ...adminCookieOptions(),
      name: ADMIN_COOKIE,
      value: createAdminSessionToken(),
      maxAge: SESSION_MAX_AGE_SECONDS,
    })
    return response
  } catch (error) {
    return errorResponse(error)
  }
}

export async function DELETE() {
  const response = NextResponse.json({ owner: false })
  response.cookies.set({
    ...adminCookieOptions(),
    name: ADMIN_COOKIE,
    value: '',
    maxAge: 0,
  })
  return response
}
