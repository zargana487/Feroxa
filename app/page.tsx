import Link from 'next/link'
import { ArrowRight, Coins, Eye, Music, Share2 } from 'lucide-react'
import { ProfilePreview } from '@/components/landing/profile-preview'
import { SiteFooter } from '@/components/layout/site-footer'
import { SiteNav } from '@/components/layout/site-nav'

const FEATURES = [
  {
    icon: Share2,
    title: 'All your links in one place',
    body: 'Jubbio, Discord, YouTube, Spotify, GitHub and more, each with a clear icon, opening in a new tab.',
  },
  {
    icon: Music,
    title: 'Your music',
    body: 'Add an MP3 link. Music starts when a visitor opens your page, and they control the volume.',
  },
  {
    icon: Coins,
    title: 'Earn Coins, get a name',
    body: 'Complete quests and collect Coins. Claim short usernames like 00 or 01 in the Handle Market, or sell your own.',
  },
  {
    icon: Eye,
    title: 'Who is visiting?',
    body: 'A clean view counter shows how many people have visited your page.',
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
              All your identity, on one black page.
            </h1>
            <p className="mx-auto max-w-xl text-base leading-7 text-muted-foreground text-pretty md:mx-0">
              Create a clean bio page with your avatar, a background track, and your social links. Share one address
              and let people find the rest.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Get your link
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center rounded-xl border border-border bg-card px-6 text-sm font-semibold text-foreground transition hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                I already have an account
              </Link>
            </div>
          </div>
          <div className="flex justify-center">
            <ProfilePreview />
          </div>
        </section>

        <section aria-labelledby="features-heading" className="mx-auto max-w-6xl px-5 pb-24">
          <h2 id="features-heading" className="mb-8 text-center text-2xl font-semibold tracking-tight md:text-left">
            Built for one link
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
