import { NextResponse, type NextRequest } from 'next/server'
import {
  getAccountByToken,
  getPublicAccount,
  loginAccount,
  readField,
  registerAccount,
  updateAccount,
} from '@/lib/server/accounts'
import { bearerToken, errorResponse, unauthorized } from '@/lib/server/http'
import { normalizeUsername } from '@/lib/validation'

export async function GET(request: NextRequest) {
  const token = bearerToken(request)
  if (token) {
    const account = await getAccountByToken(token)
    if (!account) return unauthorized()
    return NextResponse.json({ account })
  }

  const { searchParams } = request.nextUrl
  const account = await getPublicAccount(
    normalizeUsername(searchParams.get('username') ?? ''),
    searchParams.get('view') === '1',
  )
  if (!account) return NextResponse.json({ error: 'Profil bulunamadı.' }, { status: 404 })
  return NextResponse.json({ account })
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)

  try {
    switch (readField(body, 'action')) {
      case 'register':
        return NextResponse.json(await registerAccount(body), { status: 201 })
      case 'login':
        return NextResponse.json(await loginAccount(body))
      default:
        return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 })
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
