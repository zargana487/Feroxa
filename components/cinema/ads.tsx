'use client'

import { useEffect, useState } from 'react'
import type { Ad, AdSettings } from '@/lib/cinema/types'

interface AdsPayload {
  banners: Ad[]
  preroll: Ad | null
  prerollEnabled: boolean
}

export function useAds() {
  const [data, setData] = useState<AdsPayload>({ banners: [], preroll: null, prerollEnabled: false })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    fetch('/api/cinema/ads')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: AdsPayload | null) => {
        if (!cancelled && json) setData(json)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { ...data, loading }
}

export function BannerAd({
  placement,
  className,
  placeholder,
}: {
  placement: 'home_top' | 'sidebar' | 'below_player'
  className?: string
  placeholder?: React.ReactNode
}) {
  const { banners, loading } = useAds()
  if (loading) return null
  const ad = banners.find((b) => b.placement === placement)
  if (!ad) return placeholder ? <>{placeholder}</> : null

  return (
    <div className={className}>
      {ad.type === 'banner_html' && ad.html_code && (
        <div className="overflow-hidden rounded-2xl border border-white/10" dangerouslySetInnerHTML={{ __html: ad.html_code }} />
      )}
      {ad.type === 'banner_image' && ad.image_url && (
        <a href={ad.click_url ?? '#'} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-2xl border border-white/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ad.image_url} alt="Reklam" className="w-full object-cover" />
        </a>
      )}
    </div>
  )
}

export { type AdSettings }
