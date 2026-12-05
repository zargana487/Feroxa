import Link from 'next/link'
import { ArrowRight, Coins, Eye, Music, Share2 } from 'lucide-react'
import { ProfilePreview } from '@/components/landing/profile-preview'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteNav } from '@/components/layout/site-nav'

const FEATURES = [
  {
    icon: Share2,
    title: 'Tüm bağlantılar tek yerde',
    body: 'Jubbio, Discord, YouTube, Spotify, GitHub ve daha fazlası; her biri net bir simgeyle, yeni sekmede açılır.',
  },
  {
    icon: Music,
    title: 'Senin müziğin',
    body: 'Bir MP3 bağlantısı ekle. Ziyaretçi sayfaya girdiğinde müzik başlar; sesi onlar kontrol eder.',
  },
  {
    icon: Coins,
    title: 'Jeton kazan, isim al',
    body: 'Görevleri tamamla, Jeton topla. İsim Pazarı\'nda 00, 01 gibi kısa kullanıcı adlarını al ya da kendi adını sat.',
  },
  {
    icon: Eye,
    title: 'Kimler uğruyor?',
    body: 'Sade bir görüntülenme sayacı, sayfanı kaç kişinin ziyaret ettiğini gösterir.',
  },
] as const

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-black text-foreground">
      <SiteNav />

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:grid-cols-2 md:py-24">
          <div className="space-y-6 text-center md:text-left">
            <h1 className="text-4xl font-semibold leading-tight tracking-tight text-balance sm:text-5xl">
              Tüm kimliğin, tek siyah sayfada.
            </h1>
            <p className="mx-auto max-w-xl text-base leading-7 text-muted-foreground text-pretty md:mx-0">
              Avatarın, bir arka plan parçan ve sosyal medya bağlantılarınla şık bir biyografi sayfası oluştur. Tek
              bir adresi paylaş, gerisini onlar bulsun.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Linkini al
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center rounded-xl border border-border bg-card px-6 text-sm font-semibold text-foreground transition hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Zaten hesabım var
              </Link>
            </div>
          </div>
          <div className="flex justify-center">
            <ProfilePreview />
          </div>
        </section>

        <section aria-labelledby="features-heading" className="mx-auto max-w-6xl px-5 pb-24">
          <h2 id="features-heading" className="mb-8 text-center text-2xl font-semibold tracking-tight md:text-left">
            Tek bağlantı için tasarlandı
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <article key={title} className="rounded-2xl border border-border bg-card p-6">
                <Icon className="mb-5 size-5 text-foreground" aria-hidden="true" />
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground text-pretty">{body}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
