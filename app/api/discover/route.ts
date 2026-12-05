import { NextResponse } from 'next/server'
import { getLeaderboards } from '@/lib/server/wallet'
import { errorResponse } from '@/lib/server/http'

export async function GET() {
  try {
    return NextResponse.json(await getLeaderboards())
  } catch (error) {
    return errorResponse(error)
  }
}
