import { Crown } from 'lucide-react'
import { EffectCanvas } from '@/components/effects/effect-canvas'
import type { CustomEffect, ProfileEffectId } from '@/lib/effects'

const DARK_VOID_STYLE = {
  background:
    'radial-gradient(circle at 50% 0%, rgba(88, 28, 135, 0.35), transparent 60%), radial-gradient(ellipse at center, transparent 35%, rgba(0, 0, 0, 0.85) 80%)',
}

const GOLDEN_GLOW_STYLE = {
  background: 'radial-gradient(circle at 50% 0%, rgba(251, 191, 36, 0.28), transparent 55%)',
}

type ProfileEffectProps = {
  effect: ProfileEffectId
  custom?: CustomEffect | null
}

// Canvas-driven effects render through EffectCanvas; the two gradient-only effects stay as plain CSS layers.
export function ProfileEffect({ effect, custom = null }: ProfileEffectProps) {
  if (effect === 'dark-void') {
    return <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={DARK_VOID_STYLE} />
  }

  if (effect === 'golden-crown') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-start justify-center pt-6"
        style={GOLDEN_GLOW_STYLE}
      >
        <Crown className="h-10 w-10 text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.8)]" />
      </div>
    )
  }

  return <EffectCanvas effect={effect} custom={custom} />
}
