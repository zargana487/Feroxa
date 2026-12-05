import { randomInt } from 'node:crypto'
import { DAY_MS, GAMBLER_WIN } from '@/lib/economy'
import { AccountError, requireAccountByToken } from '@/lib/server/accounts'
import { mutateState } from '@/lib/server/profile-store'
import { recordTransaction } from '@/lib/server/wallet'

export const MIN_BET = 10
export const MAX_BET = 1_000_000

export const SLOT_SYMBOLS = ['🍒', '🍋', '🔔', '⭐', '7️⃣'] as const
const JACKPOT_SYMBOL = '7️⃣'
const PLAIN_SYMBOLS = SLOT_SYMBOLS.filter((symbol) => symbol !== JACKPOT_SYMBOL)

export type GameResult = {
  game: 'slot' | 'coinflip' | 'wheel'
  bet: number
  multiplier: number
  payout: number
  net: number
  coins: number
  reels?: string[]
  outcome?: 'yazi' | 'tura'
  pick?: 'yazi' | 'tura'
  wheelPrize?: 'feroxy' | 'coins' | 'empty'
  wheelLabel?: string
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

export async function playWheel(token: string): Promise<GameResult> {
  return mutateState((state) => {
    const account = requireAccountByToken(state, token) as typeof account & { wheelClaimedAt?: string | null }
    const now = Date.now()

    if (account.wheelClaimedAt) {
      const elapsed = now - Date.parse(account.wheelClaimedAt)
      if (elapsed < DAY_MS) {
        const remainingMs = DAY_MS - elapsed
        const hours = Math.floor(remainingMs / (1000 * 60 * 60))
        const minutes = Math.ceil((remainingMs % (1000 * 60 * 60)) / (1000 * 60))
        throw new AccountError(429, `Günlük çark hakkını kullandın. ${hours} saat ${minutes} dakika sonra tekrar çevirebilirsin.`)
      }
    }

    account.wheelClaimedAt = new Date(now).toISOString()

    // 1000 üzerinden zar atılır: 0 -> %0.1 (3 Günlük Feroxy), 1..299 -> %29.9 (100k Jeton), 300..999 -> %70 (Boş)
    const roll = randomInt(1000)

    if (roll === 0) {
      const currentUntil = account.feroxyUntil ? Date.parse(account.feroxyUntil) : 0
      const baseTime = currentUntil > now ? currentUntil : now
      account.feroxyStartDate = account.feroxyStartDate ?? new Date(now).toISOString()
      account.feroxyUntil = new Date(baseTime + 3 * DAY_MS).toISOString()

      return {
        game: 'wheel' as const,
        bet: 0,
        multiplier: 1,
        payout: 0,
        net: 0,
        coins: account.coins,
        wheelPrize: 'feroxy',
        wheelLabel: '3 Günlük Feroxy',
        won: true,
      }
    }

    if (roll < 300) {
      const prizeCoins = 100_000
      recordTransaction(account, prizeCoins, 'Günlük Çark kazancı (100.000 Jeton)')
      if (prizeCoins >= GAMBLER_WIN) account.maxGameWin = Math.max(account.maxGameWin ?? 0, prizeCoins)

      return {
        game: 'wheel' as const,
        bet: 0,
        multiplier: 1,
        payout: prizeCoins,
        net: prizeCoins,
        coins: account.coins,
        wheelPrize: 'coins',
        wheelLabel: '100.000 Jeton',
        won: true,
      }
    }

    return {
      game: 'wheel' as const,
      bet: 0,
      multiplier: 0,
      payout: 0,
      net: 0,
      coins: account.coins,
      wheelPrize: 'empty',
      wheelLabel: 'Boş',
      won: false,
    }
  })
}
