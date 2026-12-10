import { NextResponse, type NextRequest } from 'next/server'
import { readField } from '@/lib/server/accounts'
import { getFtcSnapshot, tradeFtc } from '@/lib/server/ftc'
import { bearerToken, errorResponse, readNumber, unauthorized } from '@/lib/server/http'

export async function GET(request: NextRequest) {
  try {
    return NextResponse.json({ ftc: await getFtcSnapshot(bearerToken(request)) })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: NextRequest) {
  const token = bearerToken(request)
  if (!token) return unauthorized()

  const body = await request.json().catch(() => null)
  const action = readField(body, 'action')
  if (action !== 'buy' && action !== 'sell') {
    return NextResponse.json({ error: 'Geçersiz işlem.' }, { status: 400 })
  }

  try {
    return NextResponse.json({ ftc: await tradeFtc(token, action, readNumber(body, 'units')) })
  } catch (error) {
    return errorResponse(error)
  }
}
