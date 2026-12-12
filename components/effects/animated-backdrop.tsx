'use client'

import { useRef } from 'react'
import { createBackdropRenderer } from '@/components/effects/backdrop-renderers'
import { useCanvasLoop } from '@/components/effects/use-canvas-loop'
import type { AnimatedBackdropKind } from '@/lib/backgrounds'

const BACKDROP_FPS = 30

type AnimatedBackdropProps = {
  kind: AnimatedBackdropKind
}

export function AnimatedBackdrop({ kind }: AnimatedBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useCanvasLoop(canvasRef, (width, height) => createBackdropRenderer(kind, width, height), [kind], BACKDROP_FPS)

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}
