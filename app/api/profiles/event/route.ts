import { NextResponse, type NextRequest } from 'next/server'
import { bearerToken } from '@/lib/server/http'
import { parseProfileEvent, recordProfileEvent } from '@/lib/server/wrapped'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const parsed = parseProfileEvent(body)
  if (!parsed) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })

  await recordProfileEvent(parsed, bearerToken(request))
  return new NextResponse(null, { status: 204 })
}
