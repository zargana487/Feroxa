export type TitleKind = 'movie' | 'series'
export type TitleStatus = 'published' | 'upcoming'

export interface CastMember {
  name: string
  photo_url?: string
  role?: string
}

export interface Title {
  id: string
  slug: string
  kind: TitleKind
  status: TitleStatus
  title: string
  original_title: string | null
  poster_url: string | null
  backdrop_url: string | null
  overview: string | null
  year: number | null
  country: string | null
  runtime: number | null
  imdb_rating: number | null
  trailer_url: string | null
  categories: string[]
  cast_members: CastMember[]
  dub_video_url: string | null
  dub_embed_url: string | null
  orig_video_url: string | null
  orig_embed_url: string | null
  featured: boolean
  sort_order: number
  created_at: string
}

export type AdType = 'preroll' | 'banner_html' | 'banner_image'
export type AdPlacement = 'home_top' | 'sidebar' | 'below_player'

export interface Ad {
  id: string
  type: AdType
  placement: AdPlacement
  name: string
  vast_code: string | null
  video_url: string | null
  click_url: string | null
  image_url: string | null
  html_code: string | null
  active: boolean
  created_at: string
}

export interface AdSettings {
  id: string
  preroll_enabled: boolean
}

export interface AdInquiry {
  id: string
  name: string
  email: string
  company: string | null
  message: string
  created_at: string
}

export interface LeaderboardEntry {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  watch_count: number
}

export interface TitleFilters {
  kind?: TitleKind
  category?: string
  status?: TitleStatus
  search?: string
  limit?: number
}
