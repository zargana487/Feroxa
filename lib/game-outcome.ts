import type { GameResult } from '@/lib/feroxy-client'

export function describeGameOutcome(result: GameResult): string {
  if (!result.won) return `${result.bet.toLocaleString('tr-TR')} Jeton kaybettin.`
  return `${result.net.toLocaleString('tr-TR')} Jeton kazandın (${result.multiplier}x).`
}
