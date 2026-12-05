import { NextResponse, type NextRequest } from 'next/server'
import { readField } from '@/lib/server/accounts'
import { playCoinFlip, playSlot, playWheel } from '@/lib/server/games'
import { bearerToken, errorResponse, readNumber, unauthorized } from '@/lib/server/http'

export async function POST(request: NextRequest) {
  const token = bearerToken(request)
  if (!token) return unauthorized()

  const body = await request.json().catch(() => null)
  const game = readField(body, 'game')

  try {
    if (game === 'wheel') {
      return NextResponse.json({ result: await playWheel(token) })
    }

    const bet = readNumber(body, 'bet')
    if (game === 'slot') return NextResponse.json({ result: await playSlot(token, bet) })
    if (game === 'coinflip') {
      return NextResponse.json({ result: await playCoinFlip(token, bet, readField(body, 'side')) })
    }
    return NextResponse.json({ error: 'Geçersiz oyun.' }, { status: 400 })
  } catch (error) {
    return errorResponse(error)
  }
}
