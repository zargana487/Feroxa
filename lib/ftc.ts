// 1 FTC is stored as FTC_UNIT integer units, so balances never accumulate float error.
export const FTC_UNIT = 10_000
export const FTC_START_PRICE = 500_000
export const FTC_FLOOR_PRICE = 150_000
export const FTC_TICK_MS = 30_000
export const FTC_MIN_TICK_MOVE = -0.05
export const FTC_MAX_TICK_MOVE = 0.055
// Jeton volume that moves the price by the full trade impact.
export const FTC_MARKET_DEPTH = 20_000_000
export const FTC_MAX_TRADE_IMPACT = 0.03
export const FTC_MIN_UNITS = 1
export const FTC_MAX_UNITS = 1_000_000 * FTC_UNIT
export const FTC_HISTORY_LENGTH = 30

export type FtcHistoryPoint = { at: number; price: number }

export type FtcMarketState = {
  price: number
  previousPrice: number
  lastTickAt: number
  history: FtcHistoryPoint[]
}

export type FtcSnapshot = {
  price: number
  previousPrice: number
  history: FtcHistoryPoint[]
  units: number
  coins: number
}

export function createFtcMarket(now: number): FtcMarketState {
  return {
    price: FTC_START_PRICE,
    previousPrice: FTC_START_PRICE,
    lastTickAt: now,
    history: [{ at: now, price: FTC_START_PRICE }],
  }
}

export function formatFtc(units: number): string {
  return (units / FTC_UNIT).toFixed(4)
}

export function clampPrice(price: number): number {
  return Math.max(FTC_FLOOR_PRICE, Math.round(price))
}

export function movePrice(price: number, move: number): number {
  return clampPrice(price * (1 + move))
}

// Buys push the price up and sells push it down, in proportion to the Jeton volume traded.
export function tradePrice(price: number, direction: 1 | -1, jetonVolume: number): number {
  const impact = Math.min(FTC_MAX_TRADE_IMPACT, jetonVolume / FTC_MARKET_DEPTH)
  return clampPrice(price * (1 + direction * impact))
}

export function costForUnits(units: number, price: number): number {
  return Math.ceil((units * price) / FTC_UNIT)
}

export function proceedsForUnits(units: number, price: number): number {
  return Math.floor((units * price) / FTC_UNIT)
}
