import { getSessionToken } from '@/lib/local-store'
import type { FriendsOverview, ProfileSocial } from '@/lib/types'

const SOCIAL_API = '/api/social'
const NETWORK_ERROR = 'Sunucuya ulaşılamadı. Tekrar dene.'

function authHeaders(): Record<string, string> {
  const token = getSessionToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export async function fetchProfileSocial(username: string): Promise<ProfileSocial | null> {
  try {
    const response = await fetch(`${SOCIAL_API}?username=${encodeURIComponent(username)}`, {
      headers: authHeaders(),
      cache: 'no-store',
    })
    if (!response.ok) return null
    return ((await response.json()) as { social: ProfileSocial }).social
  } catch {
    return null
  }
}

export async function fetchFriendsOverview(): Promise<FriendsOverview | null> {
  if (!getSessionToken()) return null
  try {
    const response = await fetch(SOCIAL_API, { headers: authHeaders(), cache: 'no-store' })
    if (!response.ok) return null
    return ((await response.json()) as { overview: FriendsOverview }).overview
  } catch {
    return null
  }
}

export type SocialActionResult =
  | { ok: true; social?: ProfileSocial; overview?: FriendsOverview }
  | { ok: false; message: string }

export async function runSocialAction(
  action: 'like' | 'friend_request' | 'friend_accept' | 'friend_decline' | 'friend_remove' | 'request_cancel',
  payload: { username?: string; accountId?: string },
): Promise<SocialActionResult> {
  if (!getSessionToken()) return { ok: false, message: 'Bunun için giriş yapmalısın.' }
  try {
    const response = await fetch(SOCIAL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ action, ...payload }),
    })
    const data = (await response.json().catch(() => ({}))) as {
      error?: string
      social?: ProfileSocial
      overview?: FriendsOverview
    }
    if (!response.ok) return { ok: false, message: data.error ?? 'Bir şeyler ters gitti. Tekrar dene.' }
    return { ok: true, social: data.social, overview: data.overview }
  } catch {
    return { ok: false, message: NETWORK_ERROR }
  }
}
