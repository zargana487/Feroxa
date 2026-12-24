import { NextResponse, type NextRequest } from 'next/server'
import { readField } from '@/lib/server/accounts'
import { assertOwnerRequest } from '@/lib/server/admin-auth'
import {
  adminAssignBadge,
  adminCreateGiveaway,
  adminCreateProduct,
  adminDeleteProduct,
  adminEndGiveaway,
  adminRemoveBadge,
  adminUpdateProduct,
  getAdminSnapshot,
} from '@/lib/server/admin'
import { errorResponse, readNumber } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    assertOwnerRequest(request)
    return NextResponse.json({ snapshot: await getAdminSnapshot() })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: NextRequest) {
  try {
    assertOwnerRequest(request)
    const body = await request.json().catch(() => null)
    const action = readField(body, 'action')
    const productInput = () => ({
      title: readField(body, 'title'),
      category: readField(body, 'category'),
      priceTry: readNumber(body, 'priceTry'),
      stockStatus: readField(body, 'stockStatus'),
    })

    switch (action) {
      case 'badge_assign':
        await adminAssignBadge(readField(body, 'target'), readField(body, 'badge'))
        break
      case 'badge_remove':
        await adminRemoveBadge(readField(body, 'grantId'))
        break
      case 'product_create':
        await adminCreateProduct(productInput())
        break
      case 'product_update':
        await adminUpdateProduct(readField(body, 'id'), productInput())
        break
      case 'product_delete':
        await adminDeleteProduct(readField(body, 'id'))
        break
      case 'giveaway_create':
        await adminCreateGiveaway({ title: readField(body, 'title'), prize: readField(body, 'prize') })
        break
      case 'giveaway_end':
        await adminEndGiveaway(readField(body, 'id'))
        break
      default:
        return NextResponse.json({ error: 'Geçersiz işlem.' }, { status: 400 })
    }

    return NextResponse.json({ snapshot: await getAdminSnapshot() })
  } catch (error) {
    return errorResponse(error)
  }
}
