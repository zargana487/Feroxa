export const MAX_MP3_BYTES = 4 * 1024 * 1024

const MP3_MIME_TYPES = new Set(['', 'audio/mpeg', 'audio/mp3'])

export function isMp3File(file: { name: string; type: string }): boolean {
  return /\.mp3$/i.test(file.name) && MP3_MIME_TYPES.has(file.type)
}

// An ID3 tag or an MPEG frame sync word; rejects renamed non-audio files.
export function hasMp3Signature(bytes: Uint8Array): boolean {
  const hasId3Tag = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33
  const hasFrameSync = bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0
  return hasId3Tag || hasFrameSync
}
