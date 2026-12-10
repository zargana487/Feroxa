import type { FtcSnapshot } from '@/lib/ftc'
import { getSessionToken } from '@/lib/local-store'

const FTC_API = '/api/ftc'
const SESSION_MISSING_MESSAGE = 'Oturum bulunamadı. Tekrar giriş yap.'
const NETWORK_ERROR_MESSAGE = 'Sunucuya ulaşılamadı. Tekrar dene.'
const UNKNOWN_ERROR_MESSAGE = 'Bir şeyler ters gitti. Tekrar dene.'

async function readSnapshot(response: Response): Promise<FtcSnapshot> {
  const data = (await response.json().catch(() => ({}))) as { ftc?: FtcSnapshot; error?: string }
  if (!response.ok || !data.ftc) throw new Error(data.error ?? UNKNOWN_ERROR_MESSAGE)
  return data.ftc
}

export async function fetchFtcSnapshot(): Promise<FtcSnapshot> {
  const token = getSessionToken()
  let response: Response
  try {
    response = await fetch(FTC_API, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store',
    })
  } catch {
    throw new Error(NETWORK_ERROR_MESSAGE)
  }
  return readSnapshot(response)
}

export async function tradeFtc(action: 'buy' | 'sell', units: number): Promise<FtcSnapshot> {
  const token = getSessionToken()
  if (!token) throw new Error(SESSION_MISSING_MESSAGE)

  let response: Response
  try {
    response = await fetch(FTC_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action, units }),
    })
  } catch {
    throw new Error(NETWORK_ERROR_MESSAGE)
  }
  return readSnapshot(response)
}
