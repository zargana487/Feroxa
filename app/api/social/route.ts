import { NextResponse, type NextRequest } from 'next/server'
import { readField } from '@/lib/server/accounts'
import { bearerToken, errorResponse, unauthorized } from '@/lib/server/http'
import {
  cancelOrRemove,
  getFriendsOverview,
  getProfileSocial,
  respondToRequest,
  sendFriendRequest,
  toggleLike,
} from '@/lib/server/social'
import { normalizeUsername } from '@/lib/validation'

export async function GET(request: NextRequest) {
  const token = bearerToken(request)
  const username = normalizeUsername(request.nextUrl.searchParams.get('username') ?? '')

  try {
    if (username) {
      const social = await getProfileSocial(username, token)
      if (!social) return NextResponse.json({ error: 'Profil bulunamadı.' }, { status: 404 })
      return NextResponse.json({ social })
    }
    if (!token) return unauthorized()
    return NextResponse.json({ overview: await getFriendsOverview(token) })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: NextRequest) {
  const token = bearerToken(request)
  if (!token) return unauthorized()

  const body = await request.json().catch(() => null)
  const username = normalizeUsername(readField(body, 'username'))
  const accountId = readField(body, 'accountId')

  try {
    switch (readField(body, 'action')) {
      case 'like':
        return NextResponse.json({ social: await toggleLike(token, username) })
      case 'friend_request':
        return NextResponse.json({ social: await sendFriendRequest(token, username) })
      case 'friend_accept':
        return NextResponse.json({ overview: await respondToRequest(token, accountId, true) })
      case 'friend_decline':
        return NextResponse.json({ overview: await respondToRequest(token, accountId, false) })
      case 'friend_remove':
      case 'request_cancel':
        return NextResponse.json({ overview: await cancelOrRemove(token, accountId) })
      default:
        return NextResponse.json({ error: 'Geçersiz işlem.' }, { status: 400 })
    }
  } catch (error) {
    return errorResponse(error)
  }
}
