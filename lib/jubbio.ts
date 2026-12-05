export const JUBBIO_HOST = 'jubbio.com'

function ensureHttps(value: string): string | null {
  try {
    const url = new URL(value)
    if (!/^(www\.)?jubbio\.(com|net)$/i.test(url.hostname)) return null
    url.protocol = 'https:'
    return url.toString().replace(/\/$/, '')
  } catch {
    return null
  }
}

// Tam bağlantı (https://jubbio.com..., jubbio.net/...) girilirse dokunmaz;
// sadece kullanıcı adı ("ferox", "@ferox") yazılırsa profil bağlantısına çevirir.
export function normalizeJubbioLink(input: string): string {
  let value = input.trim()
  if (!value) return ''

  if (/^https?:\/\//i.test(value)) {
    return ensureHttps(value) ?? value
  }

  if (/^(www\.)?jubbio\.(net|com)(\/|$)/i.test(value)) {
    return ensureHttps(`https://${value}`) ?? `https://${value}`
  }

  value = value.replace(/^@+/, '').replace(/^\/+/, '')
  return value ? `https://${JUBBIO_HOST}/${encodeURIComponent(value)}` : ''
}

export function fixJubbioUrl(value: string): string {
  return ensureHttps(value) ?? value
}
