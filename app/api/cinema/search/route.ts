import { NextResponse, type NextRequest } from 'next/server'
import { searchTitles } from '@/lib/cinema/data'

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q') ?? ''
  if (!q.trim()) return NextResponse.json({ results: [] })
  const results = await searchTitles(q)
  return NextResponse.json({ results })
}
