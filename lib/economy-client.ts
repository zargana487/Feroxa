import { getSessionToken } from '@/lib/local-store'
import type { MarketListing, WalletSnapshot } from '@/lib/types'

const ECONOMY_API = '/api/economy'
const MARKET_API = '/api/market'
const MARKET_CACHE_KEY = 'feroxabot_v1_market'
const NETWORK_ERROR_MESSAGE = 'Could not reach the server. Try again.'
const SESSION_MISSING_MESSAGE = 'Session not found. Please sign in again.'
const UNKNOWN_ERROR_MESSAGE = 'Something went wrong. Try again.'
const DONE_MESSAGE = 'Done.'

const SUCCESS_MESSAGES: Record<string, string> = {
  daily: 'Daily reward added.',
  profile: 'Profile reward added.',
  discord: 'Server reward added.',
  share: 'Share reward added.',
  list: 'Handle listed for sale.',
  unlist: 'Handle removed from sale.',
  switch: 'Active profile changed.',
  buy: 'Handle purchased.',
  feroxy_jeton: 'Feroxy activated.',
  effect: 'Effect saved.',
}

export type ActionResult = { ok: true; message: string } | { ok: false; message: string }

export type EconomyPayload = {
  username?: string
  price?: number
  plan?: string
  effect?: string | null
}

export async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error('Request failed.')
  return (await response.json()) as T
}

export async function fetchWallet(): Promise<WalletSnapshot | null> {
  const token = getSessionToken()
  if (!token) return null

  const response = await fetch(ECONOMY_API, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!response.ok) return null

  const { wallet } = (await response.json()) as { wallet: WalletSnapshot }
  return wallet
}

export async function runEconomyAction(action: string, payload: EconomyPayload = {}): Promise<ActionResult> {
  const token = getSessionToken()
  if (!token) return { ok: false, message: SESSION_MISSING_MESSAGE }

  try {
    const response = await fetch(ECONOMY_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action, ...payload }),
    })
    const data = (await response.json().catch(() => ({}))) as { error?: string }
    if (!response.ok) return { ok: false, message: data.error ?? UNKNOWN_ERROR_MESSAGE }
    return { ok: true, message: SUCCESS_MESSAGES[action] ?? DONE_MESSAGE }
  } catch {
    return { ok: false, message: NETWORK_ERROR_MESSAGE }
  }
}

// The server is the source of truth. The last list is kept in this browser so the market still shows something offline.
export async function fetchMarketListings(): Promise<MarketListing[]> {
  try {
    const { listings } = await fetchJson<{ listings: MarketListing[] }>(MARKET_API)
    try {
      window.localStorage.setItem(MARKET_CACHE_KEY, JSON.stringify(listings))
    } catch {
      // Storage can be full or blocked; the live list is still returned.
    }
    return listings
  } catch (error) {
    try {
      const cached = window.localStorage.getItem(MARKET_CACHE_KEY)
      if (cached) return JSON.parse(cached) as MarketListing[]
    } catch {
      // Fall through to the original error.
    }
    throw error
  }
}
