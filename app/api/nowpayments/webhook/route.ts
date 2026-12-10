import { NextResponse, type NextRequest } from 'next/server'
import { handleIpn, verifyIpnSignature } from '@/lib/server/payments'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body || !verifyIpnSignature(body, request.headers.get('x-nowpayments-sig'))) {
    return NextResponse.json({ error: 'Invalid signature.' }, { status: 401 })
  }

  try {
    const outcome = await handleIpn(body)
    return NextResponse.json({ ok: true, outcome })
  } catch (error) {
    console.error('NOWPayments IPN failed:', error)
    // 500 dönmek NOWPayments'ın bildirimi daha sonra yeniden denemesini sağlar.
    return NextResponse.json({ error: 'Could not process the notification.' }, { status: 500 })
  }
}
