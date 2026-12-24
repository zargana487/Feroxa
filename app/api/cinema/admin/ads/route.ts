import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: CORS })
}

async function requireAdmin(request: NextRequest) {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) return null
  const anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
  const { data: userData } = await anon.auth.getUser(authHeader.replace('Bearer ', ''))
  if (!userData.user) return null
  const service = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
  const { data: profile } = await service
    .from('profiles')
    .select('is_admin')
    .eq('id', userData.user.id)
    .maybeSingle()
  if (!profile?.is_admin) return null
  return { service, userId: userData.user.id }
}

export async function POST(request: NextRequest) {
  const ctx = await requireAdmin(request)
  if (!ctx) return NextResponse.json({ error: 'Yetkisiz' }, { status: 403, headers: CORS })
  const body = await request.json().catch(() => null)
  const { action, payload } = body ?? {}

  try {
    if (action === 'list') {
      const [adsRes, settingsRes] = await Promise.all([
        ctx.service.from('ads').select('*').order('created_at', { ascending: false }),
        ctx.service.from('ad_settings').select('preroll_enabled').eq('id', 'global').maybeSingle(),
      ])
      return NextResponse.json(
        { ads: adsRes.data ?? [], prerollEnabled: settingsRes.data?.preroll_enabled ?? false },
        { headers: CORS }
      )
    }

    if (action === 'save') {
      if (payload.id) {
        const { error } = await ctx.service.from('ads').update(payload).eq('id', payload.id)
        if (error) return NextResponse.json({ error: error.message }, { status: 400, headers: CORS })
      } else {
        const { error } = await ctx.service.from('ads').insert(payload)
        if (error) return NextResponse.json({ error: error.message }, { status: 400, headers: CORS })
      }
      return NextResponse.json({ ok: true }, { headers: CORS })
    }

    if (action === 'delete') {
      const { error } = await ctx.service.from('ads').delete().eq('id', payload.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400, headers: CORS })
      return NextResponse.json({ ok: true }, { headers: CORS })
    }

    if (action === 'togglePreroll') {
      const { error } = await ctx.service
        .from('ad_settings')
        .upsert({ id: 'global', preroll_enabled: !!payload.enabled }, { onConflict: 'id' })
      if (error) return NextResponse.json({ error: error.message }, { status: 400, headers: CORS })
      return NextResponse.json({ ok: true }, { headers: CORS })
    }

    return NextResponse.json({ error: 'Bilinmeyen işlem' }, { status: 400, headers: CORS })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500, headers: CORS })
  }
}
