import { findBackgroundPreset } from '@/lib/backgrounds'
import { isVideoMedia } from '@/lib/media'
import type { BackgroundKind } from '@/lib/types'

type ProfileBackgroundProps = {
  kind: BackgroundKind
  value: string
}

export function ProfileBackground({ kind, value }: ProfileBackgroundProps) {
  if (kind === 'image' && isVideoMedia(value)) {
    return (
      <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden bg-background">
        <video src={value} autoPlay loop muted playsInline className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-background/60" />
      </div>
    )
  }

  if (kind === 'image') {
    return (
      <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden bg-background">
        <img src={value} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-background/60" />
      </div>
    )
  }

  const preset = findBackgroundPreset(value)
  return <div aria-hidden="true" className="fixed inset-0 -z-10 bg-background" style={{ background: preset.css }} />
}
