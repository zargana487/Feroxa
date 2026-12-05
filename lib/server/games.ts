import { randomInt } from 'node:crypto'
import { GAMBLER_WIN } from '@/lib/economy'
import { AccountError, requireAccountByToken } from '@/lib/server/accounts'
import { mutateState } from '@/lib/server/profile-store'
import { recordTransaction } from '@/lib/server/wallet'

export const MIN_BET = 10
export const MAX_BET = 1_000_000

export const SLOT_SYMBOLS = ['🍒', '🍋', '🔔', '⭐', '7️⃣'] as const
const JACKPOT_SYMBOL = '7️⃣'
const PLAIN_SYMBOLS = SLOT_SYMBOLS.filter((symbol) => symbol !== JACKPOT_SYMBOL)

export type GameResult = {
  game: 'slot' | 'coinflip'
  bet: number
  multiplier: number
  payout: number
  net: number
  coins: number
  reels?: string[]
  outcome?: 'yazi' | 'tura'
  pick?: 'yazi' | 'tura'
  won: boolean
}

// Dönüş oranı (RTP) ≈ %95: 10x %2, 3x %12, 1.5x %26 olasılıkla.
const SLOT_TABLE = [
  { upTo: 20, multiplier: 10 },
  { upTo: 20 + 120, multiplier: 3 },
  { upTo: 20 + 120 + 260, multiplier: 1.5 },
] as const

function pick<T>(items: readonly T[]): T {
  return items[randomInt(items.length)]
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = randomInt(index + 1)
    ;[copy[index], copy[other]] = [copy[other], copy[index]]
  }
  return copy
}

function buildReels(multiplier: number): string[] {
  if (multiplier === 10) return [JACKPOT_SYMBOL, JACKPOT_SYMBOL, JACKPOT_SYMBOL]
  if (multiplier === 3) {
    const symbol = pick(PLAIN_SYMBOLS)
    return [symbol, symbol, symbol]
  }
  if (multiplier === 1.5) {
    const pair = pick(PLAIN_SYMBOLS)
    const odd = pick(SLOT_SYMBOLS.filter((symbol) => symbol !== pair))
    return shuffle([pair, pair, odd])
  }
  // Kayıp: üç farklı sembol (hiçbir eşleşme görünmez).
  return shuffle([...SLOT_SYMBOLS]).slice(0, 3)
}

function validateBet(value: number): number {
  if (!Number.isInteger(value) || value < MIN_BET || value > MAX_BET) {
    throw new AccountError(
      422,
      `Bahis ${MIN_BET.toLocaleString('tr-TR')} ile ${MAX_BET.toLocaleString('tr-TR')} Jeton arasında olmalı.`,
    )
  }
  return value
}

export async function playSlot(token: string, betInput: number): Promise<GameResult> {
  const bet = validateBet(betInput)
  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    if (account.coins < bet) throw new AccountError(402, 'Yeterli Jeton yok.')

    const roll = randomInt(1000)
    const multiplier = SLOT_TABLE.find((row) => roll < row.upTo)?.multiplier ?? 0
    const payout = Math.floor(bet * multiplier)
    const net = payout - bet

    recordTransaction(account, net, multiplier > 0 ? `Slot kazancı (${multiplier}x)` : 'Slot kaybı')
    if (payout >= GAMBLER_WIN) account.maxGameWin = Math.max(account.maxGameWin ?? 0, payout)

    return {
      game: 'slot' as const,
      bet,
      multiplier,
      payout,
      net,
      coins: account.coins,
      reels: buildReels(multiplier),
      won: multiplier > 0,
    }
  })
}

export async function playCoinFlip(token: string, betInput: number, side: string): Promise<GameResult> {
  const bet = validateBet(betInput)
  if (side !== 'yazi' && side !== 'tura') throw new AccountError(422, 'Yazı veya Tura seç.')

  return mutateState((state) => {
    const account = requireAccountByToken(state, token)
    if (account.coins < bet) throw new AccountError(402, 'Yeterli Jeton yok.')

    const outcome: 'yazi' | 'tura' = randomInt(2) === 0 ? 'yazi' : 'tura'
    const won = outcome === side
    const payout = won ? bet * 2 : 0
    const net = payout - bet

    recordTransaction(account, net, won ? 'Yazı / Tura kazancı (2x)' : 'Yazı / Tura kaybı')
    if (payout >= GAMBLER_WIN) account.maxGameWin = Math.max(account.maxGameWin ?? 0, payout)

    return {
      game: 'coinflip' as const,
      bet,
      multiplier: won ? 2 : 0,
      payout,
      net,
      coins: account.coins,
      outcome,
      pick: side,
      won,
    }
  })
}
