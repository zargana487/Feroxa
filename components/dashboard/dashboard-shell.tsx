'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AtSign,
  ExternalLink,
  Gift,
  LogOut,
  Music,
  Palette,
  Share2,
  Sparkles,
  Store,
  Trophy,
  UserRound,
  Users,
  Wand2,
  WandSparkles,
  Film,
} from 'lucide-react'
import { BackgroundSection } from '@/components/dashboard/background-section'
import { CreatorSection } from '@/components/dashboard/creator-section'
import { EffectsSection } from '@/components/dashboard/effects-section'
import { FeroxySection } from '@/components/dashboard/feroxy-section'
import { FriendsSection } from '@/components/dashboard/friends-section'
import { HandlesSection } from '@/components/dashboard/handles-section'
import { MusicSection } from '@/components/dashboard/music-section'
import { ProfileSection } from '@/components/dashboard/profile-section'
import { ShareLink } from '@/components/dashboard/share-link'
import { WrappedSection } from '@/components/dashboard/wrapped-section'
import { WrappedStory, type WrappedMode } from '@/components/dashboard/wrapped-story'
import { SocialsSection } from '@/components/dashboard/socials-section'
import { TasksSection } from '@/components/dashboard/tasks-section'
import { CoinBalance } from '@/components/economy/coin-balance'
import { EMPTY_WALLET } from '@/lib/economy'
import type { AccountSnapshot } from '@/lib/local-store'
import { cn } from '@/lib/utils'
import { SAMPLE_WRAPPED } from '@/lib/wrapped'

const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'background', label: 'Background', icon: Palette },
  { id: 'music', label: 'Music', icon: Music },
  { id: 'socials', label: 'Links', icon: Share2 },
  { id: 'tasks', label: 'Quests', icon: Gift },
  { id: 'handles', label: 'My Handles', icon: AtSign },
  { id: 'friends', label: 'Friends & Requests', icon: Users },
  { id: 'feroxy', label: 'Feroxy', icon: Sparkles },
  { id: 'creator', label: 'Creator', icon: WandSparkles },
  { id: 'effects', label: 'Effects', icon: Wand2 },
  { id: 'wrapped', label: 'Wrapped', icon: Film },
] as const

type SectionId = (typeof SECTIONS)[number]['id']

const HEADER_LINK_CLASS =
  'inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring'

type DashboardShellProps = {
  account: AccountSnapshot
  onSaved: () => void
  onEconomyChanged: () => void
  onSignOut: () => void
}

export function DashboardShell({ account, onSaved, onEconomyChanged, onSignOut }: DashboardShellProps) {
  const { profile, links } = account
  const wallet = account.wallet ?? EMPTY_WALLET
  const [activeSection, setActiveSection] = useState<SectionId>('profile')
  const [wrappedOpen, setWrappedOpen] = useState(false)
  const [wrappedMode, setWrappedMode] = useState<WrappedMode>('self')
  const isOwner = profile.username === '00'
  const wrapped = account.wrapped
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('bolum')
    if (requested === 'arkadaslar') setActiveSection('friends')
    if (requested === 'feroxy') setActiveSection('feroxy')
  }, [])
  const activeLabel = SECTIONS.find((section) => section.id === activeSection)?.label ?? 'Profile'

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-base font-semibold">Dashboard</h1>
            <ShareLink username={profile.username} />
            {wallet.feroxy.tier && wallet.feroxy.active && wallet.feroxy.daysToNext !== null && !wallet.feroxy.manualTier && (
              <button
                type="button"
                onClick={() => setActiveSection('feroxy')}
                className="w-fit text-left text-xs text-fuchsia-300 hover:underline"
              >
                {`${wallet.feroxy.daysToNext} days until your next Feroxy badge`}
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CoinBalance coins={wallet.coins} />
            <Link href="/market" className={HEADER_LINK_CLASS}>
              <Store className="h-4 w-4" aria-hidden="true" />
              Handle Market
            </Link>
            <Link href="/feroxy" className={HEADER_LINK_CLASS}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Feroxy
            </Link>
            <Link href="/kesfet" className={HEADER_LINK_CLASS}>
              <Trophy className="h-4 w-4" aria-hidden="true" />
              Explore
            </Link>
            {isOwner && wrapped && (
              <button type="button" onClick={() => setWrappedOpen(true)} className={HEADER_LINK_CLASS}>
                <Film className="h-4 w-4" aria-hidden="true" />
                Sarılmış Önizle
              </button>
            )}
            <Link
              href={`/${profile.username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Live Preview
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={onSignOut}
              className={cn(HEADER_LINK_CLASS, 'hover:bg-secondary')}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 md:flex-row md:py-10">
        <nav aria-label="Dashboard sections" className="min-w-0 md:w-56 md:shrink-0">
          <ul className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
            {SECTIONS.map(({ id, label, icon: Icon }) => {
              const isActive = id === activeSection
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setActiveSection(id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm transition focus-visible:outline-2 focus-visible:outline-ring md:w-full',
                      isActive
                        ? 'bg-secondary text-foreground'
                        : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {label}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <section aria-labelledby="dashboard-section-title" className="min-w-0 flex-1 rounded-2xl border border-border bg-card p-5 sm:p-8">
          <h2 id="dashboard-section-title" className="mb-6 text-xl font-semibold tracking-tight">
            {activeLabel}
          </h2>
          {activeSection === 'profile' && <ProfileSection profile={profile} onSaved={onSaved} />}
          {activeSection === 'background' && <BackgroundSection profile={profile} onSaved={onSaved} />}
          {activeSection === 'music' && <MusicSection profile={profile} onSaved={onSaved} />}
          {activeSection === 'socials' && (
            <SocialsSection profileId={profile.id} links={links} onSaved={onSaved} />
          )}
          {activeSection === 'tasks' && (
            <TasksSection wallet={wallet} username={profile.username} onChanged={onEconomyChanged} />
          )}
          {activeSection === 'handles' && <HandlesSection wallet={wallet} onChanged={onEconomyChanged} />}
          {activeSection === 'friends' && <FriendsSection />}
          {activeSection === 'feroxy' && (
            <FeroxySection wallet={wallet} profile={profile} onChanged={onEconomyChanged} />
          )}
          {activeSection === 'creator' && <CreatorSection profile={profile} wallet={wallet} onSaved={onSaved} />}
          {activeSection === 'effects' && (
            <EffectsSection wallet={wallet} profile={profile} onChanged={onEconomyChanged} />
          )}
          {activeSection === 'wrapped' && (
            <WrappedSection
              profile={profile}
              links={links}
              wallet={wallet}
              wrapped={wrapped}
              onPreview={() => setWrappedOpen(true)}
            />
          )}
          {wrappedOpen && wrapped && (
            <WrappedStory
              stats={isOwner && wrappedMode === 'sample' ? SAMPLE_WRAPPED : wrapped}
              mode={isOwner ? wrappedMode : null}
              onModeChange={isOwner ? setWrappedMode : undefined}
              onClose={() => setWrappedOpen(false)}
            />
          )}
        </section>
      </div>
    </div>
  )
}
