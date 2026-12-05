import {
  siDiscord,
  siGithub,
  siInstagram,
  siKick,
  siSpotify,
  siSteam,
  siTiktok,
  siTwitch,
  siYoutube,
  type SimpleIcon,
} from 'simple-icons'
import { normalizeJubbioLink } from '@/lib/jubbio'

type SocialPlatformDefinition = {
  id: string
  label: string
  domains: readonly string[]
  brandColor: string
  icon: SimpleIcon | null
}

export const SOCIAL_PLATFORMS = [
  { id: 'jubbio', label: 'Jubbio', domains: ['jubbio.net', 'jubbio.com'], brandColor: '#7c3aed', icon: null },
  { id: 'discord', label: 'Discord', domains: ['discord.com', 'discord.gg'], brandColor: '#5865f2', icon: siDiscord },
  { id: 'instagram', label: 'Instagram', domains: ['instagram.com'], brandColor: '#e4405f', icon: siInstagram },
  { id: 'tiktok', label: 'TikTok', domains: ['tiktok.com'], brandColor: '#25f4ee', icon: siTiktok },
  { id: 'youtube', label: 'YouTube', domains: ['youtube.com', 'youtu.be'], brandColor: '#ff0000', icon: siYoutube },
  {
    id: 'steam',
    label: 'Steam',
    domains: ['steamcommunity.com', 'steampowered.com'],
    brandColor: '#66c0f4',
    icon: siSteam,
  },
  { id: 'spotify', label: 'Spotify', domains: ['open.spotify.com', 'spotify.com'], brandColor: '#1ed760', icon: siSpotify },
  { id: 'kick', label: 'Kick', domains: ['kick.com'], brandColor: '#53fc18', icon: siKick },
  { id: 'twitch', label: 'Twitch', domains: ['twitch.tv'], brandColor: '#9146ff', icon: siTwitch },
  { id: 'github', label: 'GitHub', domains: ['github.com'], brandColor: '#fafafa', icon: siGithub },
] as const satisfies readonly SocialPlatformDefinition[]

export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number]
export type SocialPlatformId = SocialPlatform['id']

export function getSocialPlatform(id: string): SocialPlatform | undefined {
  return SOCIAL_PLATFORMS.find((platform) => platform.id === id)
}

// Kaydedilecek bağlantıyı düzenler. Jubbio için kullanıcı adı veya tam bağlantı girilebilir; her zaman jubbio.net olur.
export function normalizeSocialUrl(platformId: string, value: string): string {
  return platformId === 'jubbio' ? normalizeJubbioLink(value) : value.trim()
}

// Daha önce kaydedilmiş bağlantıları da (ör. jubbio.com/{kullanıcı}) tıklanabilir hale getirir.
export function resolveSocialHref(platformId: string, value: string): string {
  return normalizeSocialUrl(platformId, value)
}

export function isAllowedSocialUrl(platform: SocialPlatform, value: string): boolean {
  try {
    const url = new URL(value)
    return (
      url.protocol === 'https:' &&
      platform.domains.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`))
    )
  } catch {
    return false
  }
}
