import { NextResponse, type NextRequest } from 'next/server'
import { readField } from '@/lib/server/accounts'
import { bearerToken, errorResponse, unauthorized } from '@/lib/server/http'
import { submitManualPayment } from '@/lib/server/payments'

// PayPal / Papara: ödemeyi yaptıktan sonra bildirim bırakılır; sahibi Dev Paneli'nden onaylar.
export async function POST(request: NextRequest) {
  const token = bearerToken(request)
  if (!token) return unauthorized()

  const body = await request.json().catch(() => null)
  try {
    await submitManualPayment(token, readField(body, 'method'), readField(body, 'plan'), readField(body, 'reference'))
    return NextResponse.json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}
