'use client'

import { useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Check, Clock, Heart, UserPlus, Users } from 'lucide-react'
import { fetchProfileSocial, runSocialAction } from '@/lib/social-client'
import { cn } from '@/lib/utils'

type ProfileSocialBarProps = {
  username: string
}

const BUTTON =
  'inline-flex items-center gap-2 rounded-xl border border-border px-3.5 py-2 text-sm font-medium transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-ring'

export function ProfileSocialBar({ username }: ProfileSocialBarProps) {
  const { data: social, mutate } = useSWR(['profile-social', username] as const, ([, name]) => fetchProfileSocial(name), {
    revalidateOnFocus: false,
  })
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  if (!social) return null

  async function act(action: 'like' | 'friend_request') {
    setPending(true)
    setMessage(null)
    const result = await runSocialAction(action, { username })
    setPending(false)
    if (!result.ok) {
      setMessage(result.message)
      return
    }
    if (result.social) await mutate(result.social, false)
  }

  const { friendState } = social

  return (
    <div className="mt-5 flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => void act('like')}
          disabled={pending || friendState === 'self'}
          aria-pressed={social.liked}
          className={cn(BUTTON, social.liked && 'border-pink-500/60 bg-pink-500/10 text-pink-300')}
        >
          <Heart className={cn('h-4 w-4', social.liked && 'fill-pink-400 text-pink-400')} aria-hidden="true" />
          {social.liked ? 'Liked' : 'Like'}
          <span className="tabular-nums text-muted-foreground">{social.likeCount.toLocaleString('en-US')}</span>
        </button>

        {friendState === 'friends' && (
          <span className={cn(BUTTON, 'cursor-default text-emerald-300 hover:bg-transparent')}>
            <Check className="h-4 w-4" aria-hidden="true" />
            You are friends
          </span>
        )}
        {friendState === 'sent' && (
          <span className={cn(BUTTON, 'cursor-default text-muted-foreground hover:bg-transparent')}>
            <Clock className="h-4 w-4" aria-hidden="true" />
            Request sent
          </span>
        )}
        {friendState === 'received' && (
          <Link href="/dashboard?bolum=arkadaslar" className={cn(BUTTON, 'text-sky-300')}>
            <Users className="h-4 w-4" aria-hidden="true" />
            Respond in dashboard
          </Link>
        )}
        {friendState === 'none' && (
          <button type="button" onClick={() => void act('friend_request')} disabled={pending} className={BUTTON}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Add friend
          </button>
        )}

        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="tabular-nums">{social.friendCount.toLocaleString('en-US')}</span> friends
        </span>
      </div>

      {!social.signedIn && (
        <p className="text-xs text-muted-foreground">
          To like and add friends,{' '}
          <Link href="/login" className="underline underline-offset-2 hover:text-foreground">
            sign in
          </Link>
          .
        </p>
      )}
      {message && (
        <p role="status" className="text-xs text-muted-foreground">
          {message}
        </p>
      )}
    </div>
  )
}
