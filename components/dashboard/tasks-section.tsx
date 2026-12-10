'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import {
  DAILY_REWARD,
  DISCORD_REWARD,
  JUBBIO_INVITE_URL,
  PROFILE_REWARD,
  SHARE_REWARD,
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
      setFeedback('Bağlantı kopyalanamadı. Tekrar dene.')
      return
    }
    await perform('share')
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Toplam bakiyen: <span className="font-semibold text-foreground">{`${wallet.coins.toLocaleString('tr-TR')} Jeton`}</span>
      </p>

      <ul className="flex flex-col gap-4">
        <li className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold">Günlük giriş ödülü</h3>
            <p className="text-sm text-muted-foreground">Her 24 saatte bir +{DAILY_REWARD} Jeton.</p>
            {dailyCountdown && (
              <p className="text-sm tabular-nums text-muted-foreground">
                Kalan süre: {formatCountdown(dailyCountdown, now)}
              </p>
            )}
          </div>
          <button
            type="button"
            className={BUTTON_CLASS}
            disabled={Boolean(dailyCountdown) || pendingAction !== null}
            onClick={() => perform('daily')}
          >
            Ödülü al
          </button>
        </li>

        <li className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold">Complete your profile</h3>
            <p className="text-sm text-muted-foreground">
              Avatar, biyografi ve en az bir bağlantı ekle. +{PROFILE_REWARD} Jeton, bir kez.
            </p>
            {tasks.profileRewardClaimed && <p className="text-sm text-muted-foreground">Ödül alındı.</p>}
          </div>
          <button
            type="button"
            className={BUTTON_CLASS}
            disabled={tasks.profileRewardClaimed || !tasks.profileComplete || pendingAction !== null}
            onClick={() => perform('profile')}
          >
            Ödülü al
          </button>
        </li>

        <li className="flex flex-col gap-3 rounded-xl border border-border p-4">
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold">Jubbio sunucusuna katıl</h3>
            <p className="text-sm text-muted-foreground">
              Sunucuya katıldıktan sonra +{DISCORD_REWARD} Jeton, bir kez.
            </p>
            {tasks.discordRewardClaimed && <p className="text-sm text-muted-foreground">Ödül alındı.</p>}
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
                  Sunucuya git
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : (
                <p className="text-sm text-muted-foreground">Sunucu bağlantısı henüz ayarlanmadı.</p>
              )}
              <button
                type="button"
                className={BUTTON_CLASS}
                disabled={!JUBBIO_INVITE_URL || !visitedServer || pendingAction !== null}
                onClick={() => perform('discord')}
              >
                Ödülü al
              </button>
            </div>
          )}
        </li>

        <li className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold">Share your profile link</h3>
            <p className="text-sm text-muted-foreground">
              Linki kopyala, her gün +{SHARE_REWARD} Jeton.
            </p>
            {shareCountdown && (
              <p className="text-sm tabular-nums text-muted-foreground">
                Yeni ödül: {formatCountdown(shareCountdown, now)}
              </p>
            )}
          </div>
          <button
            type="button"
            className={BUTTON_CLASS}
            disabled={Boolean(shareCountdown) || pendingAction !== null}
            onClick={copyProfileLinkAndClaim}
          >
            {shareCountdown ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            Linki kopyala ve ödülü al
          </button>
        </li>
      </ul>

      {feedback && (
        <p role="status" className="text-sm text-muted-foreground">
          {feedback}
        </p>
      )}
    </div>
  )
}
