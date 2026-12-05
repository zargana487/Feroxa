// Jubbio'nun doğru alan adı jubbio.net'tir. jubbio.com/{kullanıcı} bağlantıları 404 verir.
export const JUBBIO_HOST = 'jubbio.net'
const LEGACY_JUBBIO_HOSTS = new Set(['jubbio.com', 'www.jubbio.com', 'www.jubbio.net'])
const JUBBIO_HOSTS = new Set([JUBBIO_HOST, ...LEGACY_JUBBIO_HOSTS])

function rewriteHost(value: string): string | null {
  try {
    const url = new URL(value)
    if (!JUBBIO_HOSTS.has(url.hostname)) return null
    url.protocol = 'https:'
    url.hostname = JUBBIO_HOST
    return url.toString().replace(/\/$/, '')
  } catch {
    return null
  }
}

// Kullanıcı adı ("ferox", "@ferox"), alan adlı ("jubbio.net/ferox") veya tam bağlantı kabul eder.
// Her zaman https://jubbio.net/... biçiminde döner; boş girişte boş metin döner.
export function normalizeJubbioLink(input: string): string {
  let value = input.trim()
  if (!value) return ''

  if (/^https?:\/\//i.test(value)) {
    return rewriteHost(value) ?? value
  }

  if (/^(www\.)?jubbio\.(net|com)(\/|$)/i.test(value)) {
    return rewriteHost(`https://${value}`) ?? `https://${value}`
  }

  value = value.replace(/^@+/, '').replace(/^\/+/, '')
  return value ? `https://${JUBBIO_HOST}/${encodeURIComponent(value)}` : ''
}

// Sunucu davet bağlantısı gibi ortam değişkenlerinde kalmış eski jubbio.com adresini de düzeltir.
export function fixJubbioUrl(value: string): string {
  return rewriteHost(value) ?? value
}
