'use client'

import { useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Check, UserMinus, X } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'
import { fetchFriendsOverview, runSocialAction } from '@/lib/social-client'
import type { PersonSummary } from '@/lib/types'

const BUTTON =
  'inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-medium transition hover:bg-secondary disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring'

export function FriendsSection() {
  const { data, isLoading, mutate } = useSWR('friends-overview', fetchFriendsOverview, { revalidateOnFocus: false })
  const [feedback, setFeedback] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function act(
    action: 'friend_accept' | 'friend_decline' | 'friend_remove' | 'request_cancel',
    accountId: string,
  ) {
    setPending(true)
    setFeedback(null)
    const result = await runSocialAction(action, { accountId })
    setPending(false)
    if (!result.ok) {
      setFeedback(result.message)
      return
    }
    if (result.overview) await mutate(result.overview, false)
  }

  if (isLoading) return <Spinner className="py-6" />
  if (!data) return <p className="text-sm text-muted-foreground">The list could not be loaded. Refresh the page.</p>

  return (
    <div className="flex flex-col gap-8">
      <Group title={`Incoming requests (${data.incoming.length})`} empty="You have no pending friend requests.">
        {data.incoming.map((person) => (
          <PersonRow key={person.accountId} person={person}>
            <button type="button" disabled={pending} onClick={() => void act('friend_accept', person.accountId)} className={BUTTON}>
              <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Accept
            </button>
            <button type="button" disabled={pending} onClick={() => void act('friend_decline', person.accountId)} className={BUTTON}>
              <X className="h-4 w-4 text-red-400" aria-hidden="true" />
              Decline
            </button>
          </PersonRow>
        ))}
      </Group>

        <Group title={`Friends (${data.friends.length})`} empty="No friends yet. Press “Add friend” on a profile.">
        {data.friends.map((person) => (
          <PersonRow key={person.accountId} person={person}>
            <button type="button" disabled={pending} onClick={() => void act('friend_remove', person.accountId)} className={BUTTON}>
              <UserMinus className="h-4 w-4" aria-hidden="true" />
              Remove
            </button>
          </PersonRow>
        ))}
      </Group>

      <Group title={`Sent requests (${data.sent.length})`} empty="You have no pending requests.">
        {data.sent.map((person) => (
          <PersonRow key={person.accountId} person={person}>
            <button type="button" disabled={pending} onClick={() => void act('request_cancel', person.accountId)} className={BUTTON}>
              Cancel
            </button>
          </PersonRow>
        ))}
      </Group>

      {feedback && (
        <p role="status" className="text-sm text-muted-foreground">
          {feedback}
        </p>
      )}
    </div>
  )
}

function Group({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children.length === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : <ul className="flex flex-col gap-2">{children}</ul>}
    </section>
  )
}

function PersonRow({ person, children }: { person: PersonSummary; children: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3">
      <Link href={`/${person.username}`} className="flex min-w-0 items-center gap-3 hover:underline">
        {person.avatarUrl ? (
          <img src={person.avatarUrl} alt="" className="h-9 w-9 rounded-full border border-border object-cover" />
        ) : (
          <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-secondary text-sm">
            {person.displayName.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">{person.displayName}</span>
          <span className="truncate text-xs text-muted-foreground">@{person.username}</span>
        </span>
      </Link>
      <div className="flex flex-wrap gap-2">{children}</div>
    </li>
  )
}
