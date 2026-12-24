import { NextResponse } from 'next/server'
import { getStoreCatalog } from '@/lib/server/admin'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json({ catalog: await getStoreCatalog() })
}
