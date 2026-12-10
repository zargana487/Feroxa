import { NextResponse, type NextRequest } from 'next/server'
import {
  getAccountByToken,
  getPublicAccount,
  hashAddress,
  loginAccount,
  readField,
  registerAccount,
  updateAccount,
} from '@/lib/server/accounts'
import { bearerToken, clientIp, errorResponse, unauthorized } from '@/lib/server/http'
import { normalizeUsername } from '@/lib/validation'

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const username = searchParams.get('username')

  // A username request is a public view, even when the viewer is signed in; the token only identifies the viewer.
  if (username !== null) {
    const account = await getPublicAccount(normalizeUsername(username), {
      countView: searchParams.get('view') === '1',
      viewerToken: bearerToken(request),
      addressHash: hashAddress(clientIp(request)),
    })
    if (!account) return NextResponse.json({ error: 'Profile not found.' }, { status: 404 })
    return NextResponse.json({ account })
  }

  const token = bearerToken(request)
  if (!token) return unauthorized()
  const account = await getAccountByToken(token)
  if (!account) return unauthorized()
  return NextResponse.json({ account })
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)

  try {
    switch (readField(body, 'action')) {
      case 'register':
        return NextResponse.json(await registerAccount(body, hashAddress(clientIp(request))), { status: 201 })
      case 'login':
        return NextResponse.json(await loginAccount(body))
      default:
        return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
    }
  } catch (error) {
    return errorResponse(error)
  }
}

export async function PUT(request: NextRequest) {
  const token = bearerToken(request)
  if (!token) return unauthorized()

  const body = await request.json().catch(() => null)

  try {
    return NextResponse.json({ account: await updateAccount(token, body) })
  } catch (error) {
    return errorResponse(error)
  }
}
