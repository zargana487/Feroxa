import { NextResponse, type NextRequest } from 'next/server'
import { readField } from '@/lib/server/accounts'
import { bearerToken, errorResponse, unauthorized } from '@/lib/server/http'
import { createCryptoInvoice } from '@/lib/server/payments'

// Kripto ödeme oluşturur. Para, NOWPayments panelinde tanımlı ödeme (payout) cüzdanına (Trust Wallet adresin) gider.
export async function POST(request: NextRequest) {
  const token = bearerToken(request)
  if (!token) return unauthorized()

  const body = await request.json().catch(() => null)
  try {
    const invoice = await createCryptoInvoice(token, readField(body, 'plan'), readField(body, 'coin').toLowerCase())
    return NextResponse.json({ invoice })
  } catch (error) {
    return errorResponse(error)
  }
}
