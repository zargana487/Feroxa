import { tierLabel } from '@/lib/feroxy'
import type { Profile, SocialLink, WalletSnapshot } from '@/lib/types'

type WrappedSectionProps = {
  profile: Profile
  links: SocialLink[]
  wallet: WalletSnapshot
}

export function WrappedSection({ profile, links, wallet }: WrappedSectionProps) {
  const stats = [
    { label: 'Total profile views', value: profile.view_count },
    { label: 'Coins balance', value: wallet.coins },
    { label: 'Daily login streak', value: wallet.dailyStreak },
    { label: 'Friends invited', value: wallet.tasks.invitedCount },
    { label: 'Coins from invites', value: wallet.tasks.invitedCoins },
    { label: 'Badges earned', value: wallet.badges.length },
    { label: 'Handles owned', value: wallet.handles.length },
    { label: 'Links on profile', value: links.length },
  ]
  const feroxyLabel = wallet.feroxy.active && wallet.feroxy.tier ? tierLabel(wallet.feroxy.tier) : 'Not active'

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="wrapped-headline" className="flex flex-col gap-2 rounded-2xl bg-secondary/60 p-6">
        <p className="text-sm text-muted-foreground">{`@${profile.username}`}</p>
        <p id="wrapped-headline" className="text-5xl font-bold tabular-nums">
          {wallet.tasks.uniqueViews.toLocaleString('en-US')}
        </p>
        <p className="text-sm text-muted-foreground">unique visitors have viewed your profile.</p>
      </section>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col gap-1 rounded-xl border border-border p-4">
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{stat.value.toLocaleString('en-US')}</dd>
          </div>
        ))}
      </dl>

      <p className="text-sm text-muted-foreground">{`Feroxy: ${feroxyLabel}`}</p>
    </div>
  )
}
