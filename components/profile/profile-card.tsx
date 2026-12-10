import type { CSSProperties, ReactNode } from 'react'
import { Eye, MapPin } from 'lucide-react'
import { SocialLinkButton } from '@/components/profile/social-link-button'
import { BadgeChips } from '@/components/economy/badge-chips'
import { ProfileEffect } from '@/components/profile/profile-effect'
import { fontFamilyFor, type ProfileStyle } from '@/lib/feroxy'
import { isVideoMedia } from '@/lib/media'
import type { BadgeId, Profile, SocialLink } from '@/lib/types'
import { cn } from '@/lib/utils'

type ProfileCardProps = {
  profile: Profile
  links: SocialLink[]
  viewCount: number
  badges?: BadgeId[]
  // Yalnızca aktif Feroxy sahiplerinde dolu gelir.
  style?: ProfileStyle | null
  children?: ReactNode
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

export function ProfileCard({ profile, links, viewCount, badges = [], style = null, children }: ProfileCardProps) {
  const fontFamily = fontFamilyFor(style?.font ?? null)
  const nameStyle: CSSProperties = {
    fontFamily,
    ...(style?.glow ? ({ '--glow': style.glowColor, color: '#ffffff' } as CSSProperties) : {}),
  }
  const frameStyle = style?.frame ? ({ '--frame': style.frameColor } as CSSProperties) : undefined
  const displayId = profile.username === '00' ? 1 : profile.join_order

  return (
    <div className={cn('w-full min-w-0 max-w-md rounded-3xl', style?.frame && 'feroxy-frame')} style={frameStyle}>
    <article
      style={fontFamily ? { fontFamily } : undefined}
      className="relative w-full min-w-0 max-w-md overflow-hidden rounded-3xl border border-border bg-card/70 p-6 shadow-2xl shadow-background/60 backdrop-blur-xl sm:p-8"
    >
      {profile.effect && <ProfileEffect effect={profile.effect} />}
      <header className="relative flex flex-col items-center gap-4 text-center">
        {profile.avatar_url && isVideoMedia(profile.avatar_url) ? (
          <video
            src={profile.avatar_url}
            autoPlay
            loop
            muted
            playsInline
            aria-label={`${profile.display_name} avatarı`}
            className="h-24 w-24 rounded-full border border-border object-cover"
          />
        ) : profile.avatar_url ? (
          <img
            src={profile.avatar_url}
            alt={`${profile.display_name} avatarı`}
            className="h-24 w-24 rounded-full border border-border object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-24 w-24 items-center justify-center rounded-full border border-border bg-secondary text-2xl font-semibold text-secondary-foreground"
          >
            {getInitials(profile.display_name || profile.username)}
          </div>
        )}

        <div className="w-full min-w-0 space-y-1">
          <h1
            style={nameStyle}
            className={cn('text-2xl font-semibold tracking-tight text-balance break-words', style?.glow && 'feroxy-neon')}
          >
            {profile.display_name}
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <p className="break-all text-sm text-muted-foreground">@{profile.username}</p>
            {typeof displayId === 'number' && displayId > 0 && (
              <span className="inline-flex items-center rounded-md border border-border/80 bg-secondary/70 px-2 py-0.5 font-mono text-xs font-medium text-foreground">
                ID #{displayId}
              </span>
            )}
          </div>
        </div>

        <BadgeChips badges={badges} iconsOnly className="justify-center" />

        {profile.location && (
          <p className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">{profile.location}</span>
          </p>
        )}
      </header>

      {profile.bio && (
        <p className="mt-6 whitespace-pre-line break-words text-center text-sm leading-relaxed text-pretty">
          {profile.bio}
        </p>
      )}

      {links.length > 0 && (
        <ul className="mt-6 flex flex-wrap justify-center gap-3">
          {links.map((link) => (
            <li key={link.platform}>
              <SocialLinkButton link={link} />
            </li>
          ))}
        </ul>
      )}

      <footer className="mt-8 flex items-center justify-start border-t border-border pt-4">
        <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only">Profile views:</span>
          <span className="tabular-nums">{viewCount.toLocaleString('en-US')}</span>
        </p>
      </footer>
      {children}
    </article>
    </div>
  )
}
