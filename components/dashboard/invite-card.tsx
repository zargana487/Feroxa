'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { INVITE_REWARD } from '@/lib/economy'
import { getInviteUrl } from '@/lib/share'

type InviteCardProps = {
  username: string
  invitedCount: number
  invitedCoins: number
}

type CopyStatus = 'idle' | 'copied' | 'failed'

const COPY_BUTTON_CLASS =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function InviteCard({ username, invitedCount, invitedCoins }: InviteCardProps) {
  const [status, setStatus] = useState<CopyStatus>('idle')
  const inviteUrl = getInviteUrl(username)

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <section aria-labelledby="invite-title" className="flex flex-col gap-4 rounded-xl border border-border p-4">
      <div className="flex flex-col gap-1">
        <h3 id="invite-title" className="font-semibold">
          Invite friends
        </h3>
        <p className="text-sm text-muted-foreground">
          {`You get +${INVITE_REWARD.toLocaleString('en-US')} Coins for every new account that signs up with your link.`}
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          readOnly
          value={inviteUrl}
          aria-label="Your invite link"
          onFocus={(event) => event.currentTarget.select()}
          className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        />
        <button type="button" onClick={() => void copyInvite()} className={COPY_BUTTON_CLASS}>
          {status === 'copied' ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
          {status === 'copied' ? 'Copied' : 'Copy'}
        </button>
      </div>

      {status === 'failed' && (
        <p role="status" className="text-sm text-muted-foreground">
          Could not copy. Select the link and copy it manually.
        </p>
      )}

      <dl className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1 rounded-lg bg-secondary/60 p-3">
          <dt className="text-xs text-muted-foreground">Invites</dt>
          <dd className="text-xl font-semibold tabular-nums">{invitedCount.toLocaleString('en-US')}</dd>
        </div>
        <div className="flex flex-col gap-1 rounded-lg bg-secondary/60 p-3">
          <dt className="text-xs text-muted-foreground">Coins earned from invites</dt>
          <dd className="text-xl font-semibold tabular-nums">{invitedCoins.toLocaleString('en-US')}</dd>
        </div>
      </dl>
    </section>
  )
}
