import type { CSSProperties } from 'react'
import { SocialIcon } from '@/components/social-icon'
import { getSocialPlatform, resolveSocialHref } from '@/lib/social-platforms'
import type { SocialLink } from '@/lib/types'

type SocialLinkButtonProps = {
  link: SocialLink
}

export function SocialLinkButton({ link }: SocialLinkButtonProps) {
  const platform = getSocialPlatform(link.platform)
  if (!platform) return null

  return (
    <a
      // Eski jubbio.com/{kullanıcı} bağlantıları da jubbio.net'e çevrilir; 404 vermez.
      href={resolveSocialHref(link.platform, link.url)}
      target="_blank"
      rel="noopener noreferrer me"
      aria-label={`${platform.label} profili`}
      title={platform.label}
      style={{ '--brand': platform.brandColor } as CSSProperties}
      className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-background text-foreground transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_24px_-4px_var(--brand)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <SocialIcon platformId={link.platform} className="h-5 w-5" />
    </a>
  )
}
