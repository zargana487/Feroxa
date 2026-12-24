import { createServerSupabaseClient } from '@/lib/supabase/server'
import type { Ad, AdSettings, LeaderboardEntry, Title, TitleFilters } from './types'

export async function getTitles(filters: TitleFilters = {}): Promise<Title[]> {
  const supabase = await createServerSupabaseClient()
  let query = supabase
    .from('titles')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (filters.kind) query = query.eq('kind', filters.kind)
  if (filters.status) query = query.eq('status', filters.status)
  if (filters.category) query = query.contains('categories', [filters.category])
  if (filters.search) query = query.ilike('title', `%${filters.search}%`)
  if (filters.limit) query = query.limit(filters.limit)

  const { data, error } = await query
  if (error) return []
  return (data ?? []) as Title[]
}

export async function getTitleBySlug(slug: string): Promise<Title | null> {
  const supabase = await createServerSupabaseClient()
  const { data } = await supabase.from('titles').select('*').eq('slug', slug).maybeSingle()
  return (data as Title) ?? null
}

export async function searchTitles(term: string): Promise<Title[]> {
  if (!term.trim()) return []
  const supabase = await createServerSupabaseClient()
  const { data } = await supabase
    .from('titles')
    .select('*')
    .eq('status', 'published')
    .ilike('title', `%${term.trim()}%`)
    .limit(8)
  return (data ?? []) as Title[]
}

export async function getLeaderboard(limit = 50): Promise<LeaderboardEntry[]> {
  const supabase = await createServerSupabaseClient()
  const { data } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url, watch_count')
    .gt('watch_count', 0)
    .order('watch_count', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(limit)
  return (data ?? []) as LeaderboardEntry[]
}

export async function getActiveAds(): Promise<{ banners: Ad[]; preroll: Ad | null; prerollEnabled: boolean }> {
  const supabase = await createServerSupabaseClient()
  const [adsResult, settingsResult] = await Promise.all([
    supabase.from('ads').select('*').eq('active', true),
    supabase.from('ad_settings').select('preroll_enabled').eq('id', 'global').maybeSingle(),
  ])
  const ads = (adsResult.data ?? []) as Ad[]
  const prerollAds = ads.filter((a) => a.type === 'preroll')
  return {
    banners: ads.filter((a) => a.type !== 'preroll'),
    preroll: prerollAds.length > 0 ? prerollAds[0] : null,
    prerollEnabled: settingsResult.data?.preroll_enabled ?? false,
  }
}
