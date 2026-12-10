import { randomUUID } from 'node:crypto'
import type { Account } from '@/lib/server/profile-store'

const MAX_TRANSACTIONS = 30

export function recordTransaction(account: Account, amount: number, label: string): void {
  account.coins += amount
  const entry = { id: randomUUID(), amount, label, createdAt: new Date().toISOString() }
  account.transactions = [entry, ...account.transactions].slice(0, MAX_TRANSACTIONS)
}
