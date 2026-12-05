import { DEFAULT_BACKGROUND_ID } from '@/lib/backgrounds'
import type { Profile } from '@/lib/types'

export const DEFAULT_OVERLAY_TEXT = 'girmek için tıkla...'
export const LEGACY_OVERLAY_TEXT = 'Girmek için tıkla'

export function createDefaultProfile(id: string, username: string): Profile {
  return {
    id,
    username,
    display_name: username,
    bio: '',
    location: '',
    avatar_url: null,
    background_kind: 'preset',
    background_value: DEFAULT_BACKGROUND_ID,
    overlay_text: DEFAULT_OVERLAY_TEXT,
    song_url: null,
    song_title: null,
    view_count: 0,
  }
}
