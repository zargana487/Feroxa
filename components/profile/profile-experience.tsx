'use client'

import { useRef, useState } from 'react'
import { AudioControl } from '@/components/profile/audio-control'
import { ProfileBackground } from '@/components/profile/profile-background'
import { ProfileEffect } from '@/components/profile/profile-effect'
import { CursorTrail } from '@/components/profile/cursor-trail'
import { ProfileCard } from '@/components/profile/profile-card'
import { ProfileSocialBar } from '@/components/profile/profile-social-bar'
import { getSessionToken } from '@/lib/local-store'
import { trackProfileEvent } from '@/lib/profile-events'
import { DEFAULT_OVERLAY_TEXT, LEGACY_OVERLAY_TEXT } from '@/lib/profile-defaults'
import type { BadgeId, Profile, SocialLink } from '@/lib/types'
import { cn } from '@/lib/utils'

const DEFAULT_VOLUME = 0.6

type ProfileExperienceProps = {
  profile: Profile
  links: SocialLink[]
  viewCount: number
  badges?: BadgeId[]
  feroxyActive?: boolean
}

export function ProfileExperience({ profile, links, viewCount, badges = [], feroxyActive = false }: ProfileExperienceProps) {
  const style = feroxyActive ? (profile.style ?? null) : null
  const audioRef = useRef<HTMLAudioElement>(null)
  const [entered, setEntered] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(DEFAULT_VOLUME)
  const hasSong = Boolean(profile.song_url)
  const overlayText =
    !profile.overlay_text || profile.overlay_text === LEGACY_OVERLAY_TEXT ? DEFAULT_OVERLAY_TEXT : profile.overlay_text

  function enter() {
    setEntered(true)
    const audio = audioRef.current
    if (!audio || !hasSong) return

    audio.volume = volume
    audio.muted = muted
    audio
      .play()
      .then(() => trackProfileEvent(profile.username, { type: 'music' }, getSessionToken()))
      .catch(() => undefined)
  }

  function toggleMute() {
    const nextMuted = !muted
    setMuted(nextMuted)
    if (audioRef.current) audioRef.current.muted = nextMuted
  }

  function changeVolume(nextVolume: number) {
    setVolume(nextVolume)
    const audio = audioRef.current
    if (!audio) return

    audio.volume = nextVolume
    if (nextVolume > 0 && muted) {
      setMuted(false)
      audio.muted = false
    }
  }

  return (
    <>
      <ProfileBackground kind={profile.background_kind} value={profile.background_value} />

      {hasSong && <audio ref={audioRef} src={profile.song_url ?? undefined} loop preload="auto" />}

      <button
        type="button"
        onClick={enter}
        inert={entered}
        className={cn(
          'fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-black/90 px-6 text-center backdrop-blur-2xl transition-opacity duration-700 ease-out focus-visible:outline-2 focus-visible:outline-ring',
          entered && 'pointer-events-none opacity-0',
        )}
      >
        <span className="max-w-full break-words text-lg font-medium tracking-wide text-foreground text-balance">
          {overlayText}
        </span>
      </button>

      {profile.effect && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
          <ProfileEffect effect={profile.effect} custom={profile.custom_effect ?? null} />
        </div>
      )}
      {style?.cursorTrail && entered && <CursorTrail color={style.cursorColor} />}

      <main className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-20 sm:px-6">
        {hasSong && (
          <AudioControl
            title={profile.song_title}
            muted={muted}
            volume={volume}
            onToggleMute={toggleMute}
            onVolumeChange={changeVolume}
          />
        )}
        <ProfileCard profile={profile} links={links} viewCount={viewCount} badges={badges} style={style}>
          <ProfileSocialBar username={profile.username} />
        </ProfileCard>
      </main>
    </>
  )
}
