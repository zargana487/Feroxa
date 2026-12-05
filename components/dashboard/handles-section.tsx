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
        Sahip olduğun isimler burada. Aktif olanın profili sitede görünür. Satış fiyatı en az 5.000 Jeton; 2
        karakterlik nadir isimlerde en az 250.000 Jeton (değerleri 250K–500K+).
      </p>

      {wallet.handles.length === 0 ? (
        <p className="text-sm text-muted-foreground">Henüz bir ismin yok.</p>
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
          <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">Aktif</span>
        )}
        {handle.username.length <= RARE_HANDLE_LENGTH && (
          <span className="rounded-full border border-amber-500/50 px-2 py-0.5 text-xs text-amber-300">Nadir isim</span>
        )}
        {isListed && (
          <span className="text-xs text-muted-foreground">{`Satışta: ${handle.listedPrice?.toLocaleString('tr-TR')} Jeton`}</span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!handle.isActive && (
          <button type="button" className={BUTTON_CLASS} onClick={() => void onAction('switch', { username: handle.username })}>
            Aktif yap
          </button>
        )}
        {isListed ? (
          <button type="button" className={BUTTON_CLASS} onClick={() => void onAction('unlist', { username: handle.username })}>
            Satıştan kaldır
          </button>
        ) : (
          <form onSubmit={submitListing} className="flex flex-wrap items-center gap-2">
            <label htmlFor={priceInputId} className="sr-only">
              {`@${handle.username} için Jeton fiyatı`}
            </label>
            <input
              id={priceInputId}
              type="number"
              inputMode="numeric"
              min={minimum}
              max={MAX_LISTING_PRICE}
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder={`En az ${minimum.toLocaleString('tr-TR')}`}
              className={INPUT_CLASS}
            />
            <button type="submit" className={BUTTON_CLASS}>
              Satışa çıkar
            </button>
          </form>
        )}
      </div>
    </li>
  )
}
