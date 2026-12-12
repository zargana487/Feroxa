'use client'

import { useRef } from 'react'
import { createEffectRenderer } from '@/components/effects/effect-renderers'
import { useCanvasLoop } from '@/components/effects/use-canvas-loop'
import type { CustomEffect, ProfileEffectId } from '@/lib/effects'

const EFFECT_FPS = 30

type EffectCanvasProps = {
  effect: ProfileEffectId
  custom: CustomEffect | null
}

export function EffectCanvas({ effect, custom }: EffectCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const customKey = custom ? `${custom.color}|${custom.shape}|${custom.speed}|${custom.density}` : ''

  useCanvasLoop(
    canvasRef,
    (width, height) => createEffectRenderer(effect, custom, width, height),
    [effect, customKey],
    EFFECT_FPS,
  )

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}
