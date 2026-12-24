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

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401, headers: CORS })
  }

  const anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
  const token = authHeader.replace('Bearer ', '')
  const { data: userData } = await anon.auth.getUser(token)
  if (!userData.user) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401, headers: CORS })

  const service = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
  const { data: profile } = await service
    .from('profiles')
    .select('is_admin')
    .eq('id', userData.user.id)
    .maybeSingle()
  if (!profile?.is_admin) {
    return NextResponse.json({ error: 'Bu işlem için yönetici olmalısın.' }, { status: 403, headers: CORS })
  }

  const body = await request.json().catch(() => null)
  const tmdbKey = process.env.TMDB_API_KEY
  if (!tmdbKey) {
    return NextResponse.json({ error: 'TMDB API anahtarı yapılandırılmamış.' }, { status: 500, headers: CORS })
  }

  const { action, query, tmdbId, title: payload } = body ?? {}

  try {
    if (action === 'search') {
      const res = await fetch(
        `https://api.themoviedb.org/3/search/movie?api_key=${tmdbKey}&language=tr-TR&query=${encodeURIComponent(query ?? '')}`
      )
      const json = await res.json()
      return NextResponse.json({ results: json.results ?? [] }, { headers: CORS })
    }

    if (action === 'details') {
      const id = tmdbId ?? payload?.tmdbId
      const [movieRes, creditsRes] = await Promise.all([
        fetch(`https://api.themoviedb.org/3/movie/${id}?api_key=${tmdbKey}&language=tr-TR`),
        fetch(`https://api.themoviedb.org/3/movie/${id}/credits?api_key=${tmdbKey}&language=tr-TR`),
      ])
      const movie = await movieRes.json()
      const credits = await creditsRes.json()

      const categoryMap: Record<number, string> = {
        28: 'Aksiyon',
        35: 'Komedi',
        27: 'Korku',
        878: 'Bilim Kurgu',
        18: 'Dram',
        53: 'Gerilim',
        16: 'Animasyon',
      }

      return NextResponse.json(
        {
          title: movie.title,
          original_title: movie.original_title,
          overview: movie.overview,
          poster_url: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : null,
          backdrop_url: movie.backdrop_path ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}` : null,
          year: movie.release_date ? Number(movie.release_date.slice(0, 4)) : null,
          runtime: movie.runtime,
          imdb_rating: movie.vote_average ? Number((movie.vote_average / 2).toFixed(1)) : null,
          country: movie.production_countries?.[0]?.name ?? null,
          trailer_url: null,
          categories: [...new Set((movie.genres ?? []).map((g: { id: number }) => categoryMap[g.id]).filter(Boolean))],
          cast_members: (credits.cast ?? []).slice(0, 10).map((c: { name: string; profile_path: string | null; character: string }) => ({
            name: c.name,
            photo_url: c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : undefined,
            role: c.character,
          })),
        },
        { headers: CORS }
      )
    }

    if (action === 'save') {
      const { error } = await service.from('titles').insert(payload)
      if (error) return NextResponse.json({ error: error.message }, { status: 400, headers: CORS })
      return NextResponse.json({ ok: true }, { headers: CORS })
    }

    if (action === 'list') {
      const { data, error } = await service.from('titles').select('*').order('created_at', { ascending: false })
      if (error) return NextResponse.json({ error: error.message }, { status: 400, headers: CORS })
      return NextResponse.json({ titles: data ?? [] }, { headers: CORS })
    }

    if (action === 'delete') {
      const { error } = await service.from('titles').delete().eq('id', payload?.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400, headers: CORS })
      return NextResponse.json({ ok: true }, { headers: CORS })
    }

    return NextResponse.json({ error: 'Bilinmeyen işlem' }, { status: 400, headers: CORS })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500, headers: CORS })
  }
}
