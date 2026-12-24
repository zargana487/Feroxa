'use client'

import { useEffect, useRef } from 'react'
import Hls from 'hls.js'

export function VideoPlayer({
  src,
  poster,
  autoPlay = false,
  onEnded,
}: {
  src: string
  poster?: string | null
  autoPlay?: boolean
  onEnded?: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video || !src) return

    let hls: Hls | null = null

    if (src.endsWith('.m3u8')) {
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src
      } else if (Hls.isSupported()) {
        hls = new Hls({ enableWorker: true, lowLatencyMode: false, capLevelToPlayerSize: true })
        hls.loadSource(src)
        hls.attachMedia(video)
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) hls?.recoverMediaError()
        })
      } else {
        video.src = src
      }
    } else {
      video.src = src
    }

    if (autoPlay) video.play().catch(() => {})

    return () => {
      hls?.destroy()
    }
  }, [src, autoPlay])

  return (
    <video
      ref={videoRef}
      poster={poster ?? undefined}
      controls
      playsInline
      onEnded={onEnded}
      className="size-full bg-black"
    />
  )
}

export function EmbedPlayer({ src, title }: { src: string; title: string }) {
  return (
    <iframe
      src={src}
      title={title}
      allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
      allowFullScreen
      referrerPolicy="origin"
      className="size-full border-0 bg-black"
    />
  )
}
