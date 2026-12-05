import { MessagesSquare } from 'lucide-react'
import { getSocialPlatform } from '@/lib/social-platforms'

type SocialIconProps = {
  platformId: string
  className?: string
}

export function SocialIcon({ platformId, className = 'h-5 w-5' }: SocialIconProps) {
  const platform = getSocialPlatform(platformId)
  if (!platform) return null

  if (!platform.icon) {
    return <MessagesSquare className={className} aria-hidden="true" />
  }

  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d={platform.icon.path} />
    </svg>
  )
}
