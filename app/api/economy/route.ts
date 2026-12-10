import { NextResponse, type NextRequest } from 'next/server'
import { readField } from '@/lib/server/accounts'
import { bearerToken, errorResponse, readNumber, unauthorized } from '@/lib/server/http'
import {
  buyHandle,
  claimDailyReward,
  claimDiscordReward,
  claimProfileReward,
  claimShareReward,
  getWallet,
  listHandleForSale,
  switchActiveHandle,
  unlistHandle,
} from '@/lib/server/wallet'
import { buyFeroxyWithJeton, setProfileEffect } from '@/lib/server/feroxy'
import { normalizeUsername } from '@/lib/validation'
import type { WalletSnapshot } from '@/lib/types'

export async function GET(request: NextRequest) {
  const token = bearerToken(request)
  if (!token) return unauthorized()

  try {
    return NextResponse.json({ wallet: await getWallet(token) })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: NextRequest) {
  const token = bearerToken(request)
  if (!token) return unauthorized()

  const body = await request.json().catch(() => null)
  const action = readField(body, 'action')
  const username = normalizeUsername(readField(body, 'username'))

  try {
    const pending = runAction(action, token, username, body)
    if (!pending) return NextResponse.json({ error: 'Invalid action.' }, { status: 400 })
    return NextResponse.json({ wallet: await pending })
  } catch (error) {
    return errorResponse(error)
  }
}

function runAction(
  action: string,
  token: string,
  username: string,
  body: unknown,
): Promise<WalletSnapshot> | null {
  switch (action) {
    case 'daily':
      return claimDailyReward(token)
    case 'profile':
      return claimProfileReward(token)
    case 'discord':
      return claimDiscordReward(token)
    case 'share':
      return claimShareReward(token)
    case 'list':
      return listHandleForSale(token, username, readNumber(body, 'price'))
    case 'unlist':
      return unlistHandle(token, username)
    case 'switch':
      return switchActiveHandle(token, username)
    case 'buy':
      return buyHandle(token, username)
    case 'feroxy_jeton':
      return buyFeroxyWithJeton(token, readField(body, 'plan'))
    case 'effect':
      return setProfileEffect(token, readField(body, 'effect'))
    default:
      return null
  }
}
