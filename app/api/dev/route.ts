import { NextResponse, type NextRequest } from 'next/server'
import { readField } from '@/lib/server/accounts'
import {
  assertDevAccess,
  createPromoCode,
  deletePromoCode,
  devChangeCoins,
  devGrantFeroxy,
  devRevokeFeroxy,
  devSetBadge,
  devSetTier,
  listPaymentRequests,
  listPromoCodes,
  resolvePaymentRequest,
  searchUsers,
} from '@/lib/server/dev'
import { errorResponse, readNumber } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    assertDevAccess(request)
    const body = await request.json().catch(() => null)
    const accountId = readField(body, 'accountId')

    switch (readField(body, 'action')) {
      case 'verify':
        return NextResponse.json({ ok: true })
      case 'search':
        return NextResponse.json({ users: await searchUsers(readField(body, 'query')) })
      case 'grant_feroxy': {
        const bonus = typeof (body as Record<string, unknown>)?.bonus === 'boolean' && (body as { bonus: boolean }).bonus
        return NextResponse.json({ user: await devGrantFeroxy(accountId, readField(body, 'plan'), bonus) })
      }
      case 'revoke_feroxy':
        return NextResponse.json({ user: await devRevokeFeroxy(accountId) })
      case 'set_tier': {
        const tier = readField(body, 'tier')
        return NextResponse.json({ user: await devSetTier(accountId, tier === '' ? null : tier) })
      }
      case 'badge':
        return NextResponse.json({ user: await devSetBadge(accountId, readField(body, 'badge'), readField(body, 'mode')) })
      case 'coins':
        return NextResponse.json({
          user: await devChangeCoins(accountId, readNumber(body, 'amount'), readField(body, 'label').slice(0, 60)),
        })
      case 'requests':
        return NextResponse.json({ requests: await listPaymentRequests() })
      case 'resolve_request':
        return NextResponse.json({
          requests: await resolvePaymentRequest(readField(body, 'requestId'), readField(body, 'decision') === 'approve'),
        })
      case 'promos':
        return NextResponse.json({ promos: await listPromoCodes() })
      case 'create_promo':
        return NextResponse.json({
          promos: await createPromoCode(readField(body, 'code'), readNumber(body, 'days'), readNumber(body, 'maxUses')),
        })
      case 'delete_promo':
        return NextResponse.json({ promos: await deletePromoCode(readField(body, 'code')) })
      default:
        return NextResponse.json({ error: 'Geçersiz işlem.' }, { status: 400 })
    }
  } catch (error) {
    return errorResponse(error)
  }
}
