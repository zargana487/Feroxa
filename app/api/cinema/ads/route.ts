import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { Ad } from '@/lib/cinema/types'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: CORS })
}

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return NextResponse.json({ banners: [], preroll: null, prerollEnabled: false }, { headers: CORS })

  const supabase = createClient(url, key)
  const [adsResult, settingsResult] = await Promise.all([
    supabase.from('ads').select('*').eq('active', true),
    supabase.from('ad_settings').select('preroll_enabled').eq('id', 'global').maybeSingle(),
  ])

  const ads = (adsResult.data ?? []) as Ad[]
  const prerolls = ads.filter((a) => a.type === 'preroll')

  return NextResponse.json(
    {
      banners: ads.filter((a) => a.type !== 'preroll'),
      preroll: prerolls[0] ?? null,
      prerollEnabled: settingsResult.data?.preroll_enabled ?? false,
    },
    { headers: CORS }
  )
}
