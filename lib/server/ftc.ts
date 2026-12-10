import { randomInt } from 'node:crypto'
import {
  costForUnits,
  createFtcMarket,
  FTC_HISTORY_LENGTH,
  FTC_MAX_TICK_MOVE,
  FTC_MAX_UNITS,
  FTC_MIN_TICK_MOVE,
  FTC_MIN_UNITS,
  FTC_TICK_MS,
  formatFtc,
  movePrice,
  proceedsForUnits,
  tradePrice,
  type FtcMarketState,
  type FtcSnapshot,
} from '@/lib/ftc'
import { AccountError, requireAccountByToken } from '@/lib/server/accounts'
import { mutateState, type Account, type StoreState } from '@/lib/server/profile-store'
import { recordTransaction } from '@/lib/server/wallet'

// Limits the work done after a long idle period; the price still moves on every visit.
const MAX_CATCHUP_TICKS = 60
const MOVE_STEPS = 100_000

function randomTickMove(): number {
  const fraction = randomInt(MOVE_STEPS + 1) / MOVE_STEPS
  return FTC_MIN_TICK_MOVE + fraction * (FTC_MAX_TICK_MOVE - FTC_MIN_TICK_MOVE)
}

function recordPoint(market: FtcMarketState, at: number): void {
  market.history = [...market.history, { at, price: market.price }].slice(-FTC_HISTORY_LENGTH)
}

// The market runs on the server clock, so every visitor sees the same price.
function advanceMarket(state: StoreState, now: number): FtcMarketState {
  state.ftcMarket ??= createFtcMarket(now)
  const market = state.ftcMarket
  const elapsedTicks = Math.floor((now - market.lastTickAt) / FTC_TICK_MS)
  const ticks = Math.min(elapsedTicks, MAX_CATCHUP_TICKS)

  for (let index = 1; index <= ticks; index += 1) {
    market.previousPrice = market.price
    market.price = movePrice(market.price, randomTickMove())
    recordPoint(market, market.lastTickAt + index * FTC_TICK_MS)
  }
  if (elapsedTicks > 0) market.lastTickAt += elapsedTicks * FTC_TICK_MS

  return market
}

function snapshotFor(market: FtcMarketState, account: Account | null): FtcSnapshot {
  return {
    price: market.price,
    previousPrice: market.previousPrice,
    history: market.history,
    units: account?.ftcUnits ?? 0,
    coins: account?.coins ?? 0,
  }
}

export async function getFtcSnapshot(token: string | null): Promise<FtcSnapshot> {
  return mutateState((state) => {
    const market = advanceMarket(state, Date.now())
    const account = token ? requireAccountByToken(state, token) : null
    return snapshotFor(market, account)
  })
}

export async function tradeFtc(token: string, action: 'buy' | 'sell', units: number): Promise<FtcSnapshot> {
  if (!Number.isInteger(units) || units < FTC_MIN_UNITS || units > FTC_MAX_UNITS) {
    throw new AccountError(
      422,
      `Miktar ${formatFtc(FTC_MIN_UNITS)} ile ${formatFtc(FTC_MAX_UNITS)} FTC arasında olmalı.`,
    )
  }

  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    const now = Date.now()
    const market = advanceMarket(state, now)
    const held = account.ftcUnits ?? 0

    if (action === 'buy') {
      const cost = costForUnits(units, market.price)
      if (account.coins < cost) throw new AccountError(402, 'Yeterli Jeton yok.')

      recordTransaction(account, -cost, `FTC alımı (${formatFtc(units)} FTC)`)
      account.ftcUnits = held + units
      market.price = tradePrice(market.price, 1, cost)
    } else {
      if (held < units) throw new AccountError(422, 'Cüzdanında bu kadar FTC yok.')

      const proceeds = proceedsForUnits(units, market.price)
      recordTransaction(account, proceeds, `FTC satışı (${formatFtc(units)} FTC)`)
      account.ftcUnits = held - units
      market.price = tradePrice(market.price, -1, proceeds)
    }
    recordPoint(market, now)

    return snapshotFor(market, account)
  })
}
