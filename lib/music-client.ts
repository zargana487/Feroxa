import { getSessionToken } from '@/lib/local-store'

const MUSIC_API = '/api/music'
const SESSION_MISSING_MESSAGE = 'Oturum bulunamadı. Tekrar giriş yap.'
const NETWORK_ERROR_MESSAGE = 'Sunucuya ulaşılamadı. Tekrar dene.'
const UPLOAD_ERROR_MESSAGE = 'Yükleme başarısız oldu. Tekrar dene.'

export type MusicUploadResult = { ok: true; url: string } | { ok: false; message: string }

export async function uploadMusicFile(file: File): Promise<MusicUploadResult> {
  const token = getSessionToken()
  if (!token) return { ok: false, message: SESSION_MISSING_MESSAGE }

  const body = new FormData()
  body.append('file', file)

  let response: Response
  try {
    response = await fetch(MUSIC_API, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body,
    })
  } catch {
    return { ok: false, message: NETWORK_ERROR_MESSAGE }
  }

  const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string }
  if (!response.ok || !data.url) return { ok: false, message: data.error ?? UPLOAD_ERROR_MESSAGE }
  return { ok: true, url: data.url }
}
