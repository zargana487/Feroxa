import { createHash } from 'node:crypto'
import { put } from '@vercel/blob'
import { NextResponse, type NextRequest } from 'next/server'
import { hasMp3Signature, isMp3File, MAX_MP3_BYTES } from '@/lib/music'
import { requireAccountByToken } from '@/lib/server/accounts'
import { bearerToken, errorResponse, unauthorized } from '@/lib/server/http'
import { readState } from '@/lib/server/profile-store'

const INVALID_FILE_MESSAGE = `Yalnızca en fazla ${MAX_MP3_BYTES / (1024 * 1024)} MB boyutunda .mp3 dosyası yükleyebilirsin.`
const MAX_NAME_LENGTH = 80

export async function POST(request: NextRequest) {
  const token = bearerToken(request)
  if (!token) return unauthorized()

  try {
    const account = requireAccountByToken(await readState(), token)
    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File) || file.size === 0 || file.size > MAX_MP3_BYTES || !isMp3File(file)) {
      return NextResponse.json({ error: INVALID_FILE_MESSAGE }, { status: 422 })
    }
    const signature = new Uint8Array(await file.slice(0, 3).arrayBuffer())
    if (!hasMp3Signature(signature)) {
      return NextResponse.json({ error: INVALID_FILE_MESSAGE }, { status: 422 })
    }

    // The namespace comes from the verified session account, never from the request.
    const owner = createHash('sha256').update(account.id).digest('hex')
    const baseName =
      file.name.replace(/\.mp3$/i, '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, MAX_NAME_LENGTH) || 'track'

    const blob = await put(`music/${owner}/${baseName}.mp3`, file, {
      access: 'public',
      contentType: 'audio/mpeg',
      addRandomSuffix: true,
      allowOverwrite: false,
    })

    return NextResponse.json({ url: blob.url })
  } catch (error) {
    return errorResponse(error)
  }
}
