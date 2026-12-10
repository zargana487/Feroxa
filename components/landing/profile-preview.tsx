import { Music } from 'lucide-react'
import { SocialIcon } from '@/components/social-icon'
import type { SocialPlatformId } from '@/lib/social-platforms'

const PREVIEW_PLATFORMS: readonly SocialPlatformId[] = ['discord', 'youtube', 'github', 'spotify', 'twitch']

export function ProfilePreview() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-sm rounded-3xl border border-border bg-card/70 p-6 shadow-2xl shadow-background/60 backdrop-blur-xl sm:p-8"
    >
      <div className="flex flex-col items-center text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full border border-border bg-secondary text-2xl font-semibold text-secondary-foreground">
          FB
        </div>
        <p className="mt-4 text-xl font-semibold tracking-tight">Your Name</p>
        <p className="text-sm text-muted-foreground">@kullaniciadi</p>
        <p className="mt-4 text-sm leading-6 text-muted-foreground text-pretty">
          Designer, developer, night owl. Everything I make lives here.
        </p>
      </div>

      <ul className="mt-6 flex flex-wrap justify-center gap-3">
        {PREVIEW_PLATFORMS.map((platformId) => (
          <li
            key={platformId}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-border text-foreground"
          >
            <SocialIcon platformId={platformId} className="h-5 w-5" />
          </li>
        ))}
      </ul>

      <div className="mt-6 flex min-w-0 items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-xs text-muted-foreground">
        <Music className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">Night Drive</span>
      </div>
    </div>
  )
}
