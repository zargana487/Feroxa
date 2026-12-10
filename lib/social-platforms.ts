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

const USERNAME_PATTERN = /^[A-Za-z0-9._-]{1,100}$/

const PROFILE_URL_TEMPLATES: Record<SocialPlatformId, (username: string) => string> = {
  jubbio: (username) => `https://jubbio.com/${username}`,
  discord: (username) => `https://discord.com/users/${username}`,
  instagram: (username) => `https://instagram.com/${username}`,
  tiktok: (username) => `https://tiktok.com/@${username}`,
  youtube: (username) => `https://youtube.com/@${username}`,
  steam: (username) => `https://steamcommunity.com/id/${username}`,
  spotify: (username) => `https://open.spotify.com/user/${username}`,
  kick: (username) => `https://kick.com/${username}`,
  twitch: (username) => `https://twitch.tv/${username}`,
  github: (username) => `https://github.com/${username}`,
}

// Accepts a username ("fas", "@fas"), a bare domain ("instagram.com/fas") or a full link, and returns the https link to save.
export function normalizeSocialUrl(platformId: string, value: string): string {
  const input = value.trim()
  if (!input) return ''
  if (platformId === 'jubbio') return normalizeJubbioLink(input)

  const platform = getSocialPlatform(platformId)
  if (!platform) return input

  if (/^https?:\/\//i.test(input)) return withHttps(input)

  const bare = input.replace(/^www\./i, '').toLowerCase()
  if (platform.domains.some((domain) => bare === domain || bare.startsWith(`${domain}/`))) {
    return withHttps(`https://${input}`)
  }

  const username = input.replace(/^@+/, '').replace(/^\/+|\/+$/g, '')
  return USERNAME_PATTERN.test(username) ? PROFILE_URL_TEMPLATES[platform.id](username) : input
}

function withHttps(value: string): string {
  try {
    const url = new URL(value)
    url.protocol = 'https:'
    return url.toString().replace(/\/$/, '')
  } catch {
    return value
  }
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
