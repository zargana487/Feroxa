import type { AdminSnapshot } from '@/lib/admin'
import type { StoreCatalog } from '@/lib/store'

const SESSION_API = '/api/admin/session'
const ADMIN_API = '/api/admin'
const STORE_API = '/api/store'
const NETWORK_ERROR_MESSAGE = 'Sunucuya ulaşılamadı. Lütfen tekrar dene.'
const UNKNOWN_ERROR_MESSAGE = 'İşlem tamamlanamadı. Lütfen tekrar dene.'

export type AdminSession = { owner: boolean }
export type AdminActionResult =
  | { ok: true; snapshot: AdminSnapshot }
  | { ok: false; message: string; unauthorized: boolean }

export async function fetchAdminSession(): Promise<AdminSession> {
  try {
    const response = await fetch(SESSION_API, { cache: 'no-store' })
    if (!response.ok) return { owner: false }
    return (await response.json()) as AdminSession
  } catch {
    return { owner: false }
  }
}

export async function loginAdmin(code: string): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const response = await fetch(SESSION_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    })
    const data = (await response.json().catch(() => ({}))) as { error?: string }
    if (!response.ok) return { ok: false, message: data.error ?? 'Erişim kodu doğrulanamadı.' }
    return { ok: true }
  } catch {
    return { ok: false, message: NETWORK_ERROR_MESSAGE }
  }
}

export async function logoutAdmin(): Promise<boolean> {
  try {
    const response = await fetch(SESSION_API, { method: 'DELETE' })
    return response.ok
  } catch {
    return false
  }
}

export async function fetchAdminSnapshot(): Promise<AdminSnapshot> {
  const response = await fetch(ADMIN_API, { cache: 'no-store' })
  const data = (await response.json().catch(() => ({}))) as { snapshot?: AdminSnapshot; error?: string }
  if (!response.ok || !data.snapshot) throw new Error(data.error ?? UNKNOWN_ERROR_MESSAGE)
  return data.snapshot
}

export async function runAdminAction(body: Record<string, unknown>): Promise<AdminActionResult> {
  try {
    const response = await fetch(ADMIN_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = (await response.json().catch(() => ({}))) as { snapshot?: AdminSnapshot; error?: string }
    if (!response.ok || !data.snapshot) {
      return {
        ok: false,
        message: data.error ?? UNKNOWN_ERROR_MESSAGE,
        unauthorized: response.status === 401,
      }
    }
    return { ok: true, snapshot: data.snapshot }
  } catch {
    return { ok: false, message: NETWORK_ERROR_MESSAGE, unauthorized: false }
  }
}

export async function fetchStoreCatalog(): Promise<StoreCatalog> {
  const response = await fetch(STORE_API, { cache: 'no-store' })
  if (!response.ok) throw new Error(UNKNOWN_ERROR_MESSAGE)
  const { catalog } = (await response.json()) as { catalog: StoreCatalog }
  return catalog
}
