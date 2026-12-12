import { CUSTOM_EFFECT_ID, PROFILE_EFFECTS, visibleEffect, type ProfileEffectId } from '@/lib/effects'
import { lookupHandle, mutateState, type Handle, type StoreState } from '@/lib/server/profile-store'
import { getSocialPlatform, type SocialPlatformId } from '@/lib/social-platforms'
import { normalizeUsername } from '@/lib/validation'
import { topPercentFor, type ProfileEvent, type WrappedStats } from '@/lib/wrapped'

export type ProfileEventRequest = { username: string; event: ProfileEvent }

export function parseProfileEvent(body: unknown): ProfileEventRequest | null {
  if (typeof body !== 'object' || body === null) return null
  const { username, type, platform } = body as Record<string, unknown>
  if (typeof username !== 'string') return null

  if (type === 'music') return { username: normalizeUsername(username), event: { type: 'music' } }
  if (type === 'link' && typeof platform === 'string' && getSocialPlatform(platform as SocialPlatformId)) {
    return {
      username: normalizeUsername(username),
      event: { type: 'link', platform: platform as SocialPlatformId },
    }
  }
  return null
}

// Owners' own visits never count. Events for unknown profiles or unlisted links are ignored.
export async function recordProfileEvent(request: ProfileEventRequest, viewerToken: string | null): Promise<void> {
  await mutateState((state) => {
    const handle = lookupHandle(state, request.username)
    if (!handle) return

    const viewer = viewerToken
      ? Object.values(state.accounts).find((account) => account.token === viewerToken)
      : undefined
    if (viewer?.id === handle.ownerId) return

    if (request.event.type === 'music') {
      if (!handle.profile.song_url) return
      handle.musicPlays = (handle.musicPlays ?? 0) + 1
      return
    }

    const { platform } = request.event
    if (!handle.links.some((link) => link.platform === platform)) return
    handle.linkClicks ??= {}
    handle.linkClicks[platform] = (handle.linkClicks[platform] ?? 0) + 1
  })
}

function effectLabel(id: ProfileEffectId): string {
  if (id === CUSTOM_EFFECT_ID) return 'Custom Effect'
  return PROFILE_EFFECTS.find((effect) => effect.id === id)?.label ?? 'Custom Effect'
}

export function buildWrappedStats(state: StoreState, handle: Handle, feroxyActive: boolean): WrappedStats {
  const views = handle.profile.view_count
  const higherCount = Object.values(state.handles).filter((other) => other.profile.view_count > views).length

  const topLinkCandidate = handle.links
    .map((link) => ({ platform: link.platform, clicks: handle.linkClicks?.[link.platform] ?? 0 }))
    .sort((a, b) => b.clicks - a.clicks)[0]
  const topLink = topLinkCandidate && topLinkCandidate.clicks > 0 ? topLinkCandidate : null

  const effectId = visibleEffect(handle.profile.effect, feroxyActive)

  return {
    username: handle.username,
    displayName: handle.profile.display_name || handle.username,
    profileViews: views,
    topPercent: views > 0 ? topPercentFor(higherCount, Object.keys(state.handles).length) : null,
    topLink,
    song: handle.profile.song_url
      ? { title: handle.profile.song_title ?? 'Profile track', plays: handle.musicPlays ?? 0 }
      : null,
    effect: effectId ? { label: effectLabel(effectId) } : null,
  }
}
