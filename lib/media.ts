const ANIMATED_URL = /\.(gif|mp4|webm)(\?|#|$)/i
const VIDEO_URL = /\.(mp4|webm)(\?|#|$)/i

// Hareketli GIF ve video, Feroxy üyeliği gerektirir.
export function isAnimatedMedia(value: string | null | undefined): boolean {
  if (!value) return false
  if (value.startsWith('data:image/gif')) return true
  return ANIMATED_URL.test(value)
}

export function isVideoMedia(value: string | null | undefined): boolean {
  if (!value) return false
  if (value.startsWith('data:video/')) return true
  return VIDEO_URL.test(value)
}
