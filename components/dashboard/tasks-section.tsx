'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import { InviteCard } from '@/components/dashboard/invite-card'
import {
  DAILY_REWARD,
  DAILY_WEEK_REWARD,
  DISCORD_REWARD,
  JUBBIO_INVITE_URL,
  PROFILE_REWARD,
  SHARE_REWARD,
  VIEW_MILESTONES,
} from '@/lib/economy'
import { runEconomyAction } from '@/lib/economy-client'
import { getShareUrl } from '@/lib/share'
import type { WalletSnapshot } from '@/lib/types'

type TasksSectionProps = {
  wallet: WalletSnapshot
  username: string
  onChanged: () => void
}

const BUTTON_CLASS =
  'inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring'

function formatCoins(amount: number): string {
  return amount.toLocaleString('en-US')
}

function useNow(): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  return now
}

function formatCountdown(targetIso: string, now: number): string {
  const totalSeconds = Math.max(0, Math.floor((Date.parse(targetIso) - now) / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':')
}

export function TasksSection({ wallet, username, onChanged }: TasksSectionProps) {
  const now = useNow()
  const [pendingAction, setPendingAction] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [visitedServer, setVisitedServer] = useState(false)
  const { tasks } = wallet

  const dailyCountdown = tasks.dailyNextAt && Date.parse(tasks.dailyNextAt) > now ? tasks.dailyNextAt : null
  const shareCountdown = tasks.shareNextAt && Date.parse(tasks.shareNextAt) > now ? tasks.shareNextAt : null

  async function perform(action: string) {
    setPendingAction(action)
    setFeedback(null)
    const result = await runEconomyAction(action)
    setPendingAction(null)
    setFeedback(result.message)
    if (result.ok) onChanged()
  }

  async function copyProfileLinkAndClaim() {
    try {
      await navigator.clipboard.writeText(getShareUrl(username))
    } catch {
      setFeedback('Could not copy the link. Try again.')
      return
    }
    await perform('share')
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Total balance: <span className="font-semibold text-foreground">{`${formatCoins(wallet.coins)} Coins`}</span>
      </p>

      <ul className="flex flex-col gap-4">
        <li className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold">Daily Login</h3>
            <p className="text-sm text-muted-foreground">
              {`Every 24 hours: +${formatCoins(DAILY_REWARD)} Coins. Reach day 7 of your streak for +${formatCoins(DAILY_WEEK_REWARD)} Coins.`}
            </p>
            {dailyCountdown && (
              <p className="text-sm tabular-nums text-muted-foreground">
                {`Time left: ${formatCountdown(dailyCountdown, now)}`}
              </p>
            )}
          </div>
          <button
            type="button"
            className={BUTTON_CLASS}
            disabled={Boolean(dailyCountdown) || pendingAction !== null}
            onClick={() => void perform('daily')}
          >
            Claim reward
          </button>
        </li>

        <li className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold">Complete your profile</h3>
            <p className="text-sm text-muted-foreground">
              {`Add an avatar, bio, and at least one link. +${formatCoins(PROFILE_REWARD)} Coins, once.`}
            </p>
            {tasks.profileRewardClaimed && <p className="text-sm text-muted-foreground">Reward claimed.</p>}
          </div>
          <button
            type="button"
            className={BUTTON_CLASS}
            disabled={tasks.profileRewardClaimed || !tasks.profileComplete || pendingAction !== null}
            onClick={() => void perform('profile')}
          >
            Claim reward
          </button>
        </li>

        <li className="flex flex-col gap-3 rounded-xl border border-border p-4">
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold">Join the Jubbio server</h3>
            <p className="text-sm text-muted-foreground">
              {`Join the server, then claim +${formatCoins(DISCORD_REWARD)} Coins, once.`}
            </p>
            {tasks.discordRewardClaimed && <p className="text-sm text-muted-foreground">Reward claimed.</p>}
          </div>
          {!tasks.discordRewardClaimed && (
            <div className="flex flex-wrap gap-2">
              {JUBBIO_INVITE_URL ? (
                <a
                  href={JUBBIO_INVITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setVisitedServer(true)}
                  className={SECONDARY_BUTTON_CLASS}
                >
                  Go to server
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : (
                <p className="text-sm text-muted-foreground">The server link is not configured yet.</p>
              )}
              <button
                type="button"
                className={BUTTON_CLASS}
                disabled={!JUBBIO_INVITE_URL || !visitedServer || pendingAction !== null}
                onClick={() => void perform('discord')}
              >
                Claim reward
              </button>
            </div>
          )}
        </li>

        <li className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold">Share your profile link</h3>
            <p className="text-sm text-muted-foreground">
              {`Copy your link to earn +${formatCoins(SHARE_REWARD)} Coins every day.`}
            </p>
            {shareCountdown && (
              <p className="text-sm tabular-nums text-muted-foreground">
                {`Next reward: ${formatCountdown(shareCountdown, now)}`}
              </p>
            )}
          </div>
          <button
            type="button"
            className={BUTTON_CLASS}
            disabled={Boolean(shareCountdown) || pendingAction !== null}
            onClick={() => void copyProfileLinkAndClaim()}
          >
            {shareCountdown ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            Copy link and claim reward
          </button>
        </li>
      </ul>

      <section aria-labelledby="view-milestones-title" className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h3 id="view-milestones-title" className="font-semibold">
            Unique profile view milestones
          </h3>
          <p className="text-sm text-muted-foreground">
            {`${formatCoins(tasks.uniqueViews)} unique views so far. Each visitor counts once per profile, and rewards are paid automatically.`}
          </p>
        </div>
        <ul className="flex flex-col gap-3">
          {VIEW_MILESTONES.map((milestone) => {
            const paid = tasks.paidViewMilestones.includes(milestone.views)
            const remaining = Math.max(0, milestone.views - tasks.uniqueViews)
            const progress = Math.min(100, Math.round((tasks.uniqueViews / milestone.views) * 100))
            return (
              <li key={milestone.views} className="flex flex-col gap-2 rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">{`${formatCoins(milestone.views)} unique views`}</span>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {`+${formatCoins(milestone.reward)} Coins`}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`Progress to ${formatCoins(milestone.views)} unique views`}
                  aria-valuemin={0}
                  aria-valuemax={milestone.views}
                  aria-valuenow={Math.min(tasks.uniqueViews, milestone.views)}
                  className="h-2 overflow-hidden rounded-full bg-secondary"
                >
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {paid
                    ? 'Reward paid'
                    : remaining === 0
                      ? 'Reached'
                      : `${formatCoins(remaining)} more to go`}
                </p>
              </li>
            )
          })}
        </ul>
      </section>

      <InviteCard
        username={username}
        invitedCount={tasks.invitedCount}
        invitedCoins={tasks.invitedCoins}
      />

      {feedback && (
        <p role="status" className="text-sm text-muted-foreground">
          {feedback}
        </p>
      )}
    </div>
  )
}
