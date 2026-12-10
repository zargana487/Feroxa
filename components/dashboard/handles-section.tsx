'use client'

import { useState, type FormEvent } from 'react'
import { AtSign } from 'lucide-react'
import { MAX_LISTING_PRICE, minimumListingPrice, RARE_HANDLE_LENGTH } from '@/lib/economy'
import { runEconomyAction } from '@/lib/economy-client'
import type { HandleSummary, WalletSnapshot } from '@/lib/types'

type HandlesSectionProps = {
  wallet: WalletSnapshot
  onChanged: () => void
}

type ActionPayload = { username?: string; price?: number }
type PerformAction = (action: string, payload?: ActionPayload) => Promise<void>

const BUTTON_CLASS =
  'inline-flex items-center rounded-xl border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring'
const INPUT_CLASS =
  'w-36 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring'

export function HandlesSection({ wallet, onChanged }: HandlesSectionProps) {
  const [feedback, setFeedback] = useState<string | null>(null)

  async function perform(action: string, payload?: ActionPayload) {
    setFeedback(null)
    const result = await runEconomyAction(action, payload)
    setFeedback(result.message)
    if (result.ok) onChanged()
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        Your handles are listed here. The active one appears on your public profile. Sale prices start at 5,000 Coins;
        2-character rare handles start at 250,000 Coins.
      </p>

      {wallet.handles.length === 0 ? (
        <p className="text-sm text-muted-foreground">You do not have any handles yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {wallet.handles.map((handle) => (
            <HandleRow key={handle.username} handle={handle} onAction={perform} />
          ))}
        </ul>
      )}

      {feedback && (
        <p role="status" className="text-sm text-muted-foreground">
          {feedback}
        </p>
      )}
    </div>
  )
}

function HandleRow({ handle, onAction }: { handle: HandleSummary; onAction: PerformAction }) {
  const [price, setPrice] = useState('')
  const isListed = handle.listedPrice !== null
  const priceInputId = `price-${handle.username}`
  const minimum = minimumListingPrice(handle.username)

  function submitListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void onAction('list', { username: handle.username, price: Number(price) })
  }

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <AtSign className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <span className="font-semibold">{handle.username}</span>
        {handle.isActive && (
          <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">Active</span>
        )}
        {handle.username.length <= RARE_HANDLE_LENGTH && (
          <span className="rounded-full border border-amber-500/50 px-2 py-0.5 text-xs text-amber-300">Rare</span>
        )}
        {isListed && (
          <span className="text-xs text-muted-foreground">
            {`For sale: ${handle.listedPrice?.toLocaleString('en-US')} Coins`}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!handle.isActive && (
          <button type="button" className={BUTTON_CLASS} onClick={() => void onAction('switch', { username: handle.username })}>
            Make active
          </button>
        )}
        {isListed ? (
          <button type="button" className={BUTTON_CLASS} onClick={() => void onAction('unlist', { username: handle.username })}>
            Remove from sale
          </button>
        ) : (
          <form onSubmit={submitListing} className="flex flex-wrap items-center gap-2">
            <label htmlFor={priceInputId} className="sr-only">
              {`Coin price for @${handle.username}`}
            </label>
            <input
              id={priceInputId}
              type="number"
              inputMode="numeric"
              min={minimum}
              max={MAX_LISTING_PRICE}
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder={`Min ${minimum.toLocaleString('en-US')}`}
              className={INPUT_CLASS}
            />
            <button type="submit" className={BUTTON_CLASS}>
              List for sale
            </button>
          </form>
        )}
      </div>
    </li>
  )
}
