import { NextResponse, type NextRequest } from 'next/server'
import { isUsernameAvailable } from '@/lib/server/accounts'
import { errorResponse } from '@/lib/server/http'
import { normalizeUsername, validateUsername } from '@/lib/validation'

export async function GET(request: NextRequest) {
  const username = normalizeUsername(request.nextUrl.searchParams.get('username') ?? '')
  if (validateUsername(username)) return NextResponse.json({ available: false })

  try {
    return NextResponse.json({ available: await isUsernameAvailable(username) })
  } catch (error) {
    return errorResponse(error)
  }
}
