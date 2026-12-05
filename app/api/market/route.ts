import { NextResponse } from 'next/server'
import { getMarketListings } from '@/lib/server/wallet'
import { errorResponse } from '@/lib/server/http'

export async function GET() {
  try {
    return NextResponse.json({ listings: await getMarketListings() })
  } catch (error) {
    return errorResponse(error)
  }
}
