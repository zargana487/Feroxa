import { useState } from 'react'
import { useCountUp } from '@/components/dashboard/use-count-up'
import { WrappedParticles } from '@/components/dashboard/wrapped-particles'
import { SocialIcon } from '@/components/social-icon'
import { shareWrappedCard, wrappedHighlights } from '@/lib/wrapped-card'
import { getSocialPlatform } from '@/lib/social-platforms'
import { WRAPPED_YEAR, type WrappedStats } from '@/lib/wrapped'

type SlideProps = { stats: WrappedStats }

const SLIDE_CLASS = 'flex w-full flex-col items-center gap-6 text-center'
const CARD_CLASS = 'rounded-2xl border border-border bg-card p-5 text-left'

export function IntroSlide({ stats }: SlideProps) {
  return (
    <section aria-labelledby="wrapped-intro-title" className="relative flex min-h-[60vh] w-full flex-col items-center justify-center gap-4 overflow-hidden text-center">
      <WrappedParticles />
      <p className="relative text-sm font-medium uppercase tracking-widest text-primary">{`@${stats.username}`}</p>
      <h2 id="wrapped-intro-title" className="relative text-5xl font-bold leading-tight text-balance sm:text-6xl">
        {`${WRAPPED_YEAR} Feroxabot Sarılmış`}
      </h2>
      <p className="relative text-muted-foreground">Feroxabot yolculuğunun özeti, beş kartta.</p>
    </section>
  )
}

export function ViewsSlide({ stats }: SlideProps) {
  const views = useCountUp(stats.profileViews, 1600)

  return (
    <section aria-labelledby="wrapped-views-title" className={SLIDE_CLASS}>
      <h2 id="wrapped-views-title" className="text-2xl font-semibold text-balance">
        Toplam Profil Görüntülenmesi
      </h2>
      <p className="text-7xl font-bold tabular-nums text-primary sm:text-8xl">{views.toLocaleString('tr-TR')}</p>
      {stats.topPercent !== null ? (
        <p className="text-xl font-medium">{`En popüler %${stats.topPercent} içindesin!`}</p>
      ) : (
        <p className="text-muted-foreground">Profilin keşfedilmeye yeni başlıyor.</p>
      )}
    </section>
  )
}

export function TopLinkSlide({ stats }: SlideProps) {
  const clicks = useCountUp(stats.topLink?.clicks ?? 0, 1400)
  const platform = stats.topLink ? getSocialPlatform(stats.topLink.platform) : undefined

  if (!stats.topLink || !platform) {
    return (
      <section aria-labelledby="wrapped-link-title" className={SLIDE_CLASS}>
        <h2 id="wrapped-link-title" className="text-2xl font-semibold text-balance">
          En Çok Tıklanan Bağlantın
        </h2>
        <p className="text-muted-foreground">Henüz bağlantı tıklaması yok.</p>
      </section>
    )
  }

  return (
    <section aria-labelledby="wrapped-link-title" className={SLIDE_CLASS}>
      <h2 id="wrapped-link-title" className="text-2xl font-semibold text-balance">
        En Çok Tıklanan Bağlantın
      </h2>
      <div
        className="flex h-28 w-28 items-center justify-center rounded-3xl border border-border"
        style={{ boxShadow: `0 0 48px -8px ${platform.brandColor}` }}
      >
        <SocialIcon platformId={stats.topLink.platform} className="h-12 w-12" />
      </div>
      <p className="text-xl font-semibold">{platform.label}</p>
      <p className="text-6xl font-bold tabular-nums">{clicks.toLocaleString('tr-TR')}</p>
      <p className="text-sm text-muted-foreground">tıklama</p>
    </section>
  )
}

export function FavoritesSlide({ stats }: SlideProps) {
  const plays = useCountUp(stats.song?.plays ?? 0, 1400)

  return (
    <section aria-labelledby="wrapped-favorites-title" className={SLIDE_CLASS}>
      <h2 id="wrapped-favorites-title" className="text-2xl font-semibold text-balance">
        En Çok Dinlenen Profil Müziğin &amp; Favori Efektin
      </h2>
      <div className="grid w-full gap-4">
        <article className={CARD_CLASS}>
          <p className="text-sm text-muted-foreground">Profil müziği</p>
          <p className="truncate text-lg font-semibold">{stats.song?.title ?? 'Müzik eklenmemiş'}</p>
          {stats.song && (
            <p className="text-sm tabular-nums text-muted-foreground">{`${plays.toLocaleString('tr-TR')} dinlenme`}</p>
          )}
        </article>
        <article className={CARD_CLASS}>
          <p className="text-sm text-muted-foreground">Favori efekt</p>
          <p className="text-lg font-semibold">{stats.effect?.label ?? 'Efekt seçilmedi'}</p>
        </article>
      </div>
    </section>
  )
}

export function SummarySlide({ stats }: SlideProps) {
  const [pending, setPending] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  async function handleShare() {
    setPending(true)
    setStatus(null)
    try {
      const result = await shareWrappedCard(stats)
      if (result === 'shared') setStatus('Kart paylaşıldı.')
      if (result === 'downloaded') setStatus('Kart indirildi.')
    } catch {
      setStatus('Kart oluşturulamadı. Lütfen tekrar dene.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section aria-labelledby="wrapped-summary-title" className={SLIDE_CLASS}>
      <h2 id="wrapped-summary-title" className="text-2xl font-semibold text-balance">
        {`Feroxabot ${WRAPPED_YEAR} Özet Kartı`}
      </h2>
      <div className="w-full rounded-3xl border border-primary/40 bg-card p-6 text-left shadow-[0_0_60px_-12px_var(--primary)]">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">{`Feroxabot ${WRAPPED_YEAR}`}</p>
        <p className="mb-4 text-2xl font-bold">{`@${stats.username}`}</p>
        <dl className="grid gap-3">
          {wrappedHighlights(stats).map((highlight) => (
            <div key={highlight.label}>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">{highlight.label}</dt>
              <dd className="truncate text-base font-semibold">{highlight.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <button
        type="button"
        onClick={handleShare}
        disabled={pending}
        className="pointer-events-auto inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[0_0_28px_-4px_var(--primary)] transition hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {pending ? 'Kart hazırlanıyor…' : 'Görsel Olarak İndir / Paylaş'}
      </button>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-muted-foreground">
        {status}
      </p>
    </section>
  )
}
