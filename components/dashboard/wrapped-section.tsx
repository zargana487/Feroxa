import { Film } from 'lucide-react'
import type { Profile, SocialLink, WalletSnapshot } from '@/lib/types'
import type { WrappedStats } from '@/lib/wrapped'

type WrappedSectionProps = {
  profile: Profile
  links: SocialLink[]
  wallet: WalletSnapshot
  wrapped?: WrappedStats
  onPreview: () => void
}

export function WrappedSection({ profile, links, wallet, wrapped, onPreview }: WrappedSectionProps) {
  const summary = [
    { label: 'Profil görüntülenmesi', value: wrapped?.profileViews ?? 0 },
    { label: 'Bağlantı sayısı', value: links.length },
    { label: 'Coin', value: wallet.coins },
  ]

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby="wrapped-cta-title"
        className="flex flex-col items-start gap-4 rounded-2xl border border-primary/40 bg-card p-6 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-col gap-1">
          <h2 id="wrapped-cta-title" className="text-lg font-semibold">
            2026 Feroxabot Sarılmış
          </h2>
          <p className="text-sm text-muted-foreground">
            {`${profile.display_name || profile.username} için yıllık özetin beş kartta hazır.`}
          </p>
        </div>
        <button
          type="button"
          onClick={onPreview}
          disabled={!wrapped}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_0_28px_-4px_var(--primary)] transition hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Film className="h-4 w-4" aria-hidden="true" />
          {"Kullanıcı Gözüyle Önizle (Sarılmış'ı Başlat)"}
        </button>
      </section>

      <dl className="grid gap-4 sm:grid-cols-3">
        {summary.map((item) => (
          <div key={item.label} className="rounded-2xl border border-border bg-card p-5">
            <dt className="text-sm text-muted-foreground">{item.label}</dt>
            <dd className="mt-1 text-3xl font-bold tabular-nums">{item.value.toLocaleString('tr-TR')}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
