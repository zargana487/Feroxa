import { Coins } from 'lucide-react'

type CoinBalanceProps = {
  coins: number
}

export function CoinBalance({ coins }: CoinBalanceProps) {
  return (
    <span className="inline-flex items-center gap-2 rounded-xl border border-border bg-secondary px-3 py-2 text-sm font-semibold tabular-nums text-foreground">
      <Coins className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      {`${coins.toLocaleString('tr-TR')} Jeton`}
    </span>
  )
}
