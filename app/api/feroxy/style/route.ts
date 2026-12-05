import { NextResponse, type NextRequest } from 'next/server'
import { updateProfileStyle } from '@/lib/server/feroxy'
import { bearerToken, errorResponse, unauthorized } from '@/lib/server/http'

export async function PUT(request: NextRequest) {
  const token = bearerToken(request)
  if (!token) return unauthorized()

  const body = await request.json().catch(() => null)
  try {
    return NextResponse.json({ style: await updateProfileStyle(token, body) })
  } catch (error) {
    return errorResponse(error)
  }
}
