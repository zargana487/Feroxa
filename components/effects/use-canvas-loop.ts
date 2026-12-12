import { useEffect, type RefObject } from 'react'

export type Renderer = {
  update: (deltaSeconds: number, width: number, height: number) => void
  draw: (context: CanvasRenderingContext2D, width: number, height: number) => void
}

const MAX_DELTA_MS = 100

// Drives a sized, DPR-aware canvas. Motion pauses automatically in background tabs and is replaced by one still frame for reduced motion.
export function useCanvasLoop(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  buildRenderer: (width: number, height: number) => Renderer,
  dependencies: readonly unknown[],
  maxFps: number,
) {
  // The dependency list is supplied by each caller and describes everything buildRenderer reads.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const frameInterval = 1000 / maxFps
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    let renderer: Renderer | null = null
    let width = 0
    let height = 0
    let frameId = 0
    let lastFrameTime = 0

    function paint(deltaSeconds: number) {
      if (!renderer) return
      context?.clearRect(0, 0, width, height)
      renderer.update(deltaSeconds, width, height)
      renderer.draw(context as CanvasRenderingContext2D, width, height)
    }

    function tick(now: number) {
      frameId = requestAnimationFrame(tick)
      const elapsed = now - lastFrameTime
      if (elapsed < frameInterval) return
      lastFrameTime = now
      paint(Math.min(elapsed, MAX_DELTA_MS) / 1000)
    }

    const observer = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = Math.max(1, Math.round(width * pixelRatio))
      canvas.height = Math.max(1, Math.round(height * pixelRatio))
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      renderer = buildRenderer(width, height)
      if (reducedMotion) paint(0)
    })
    observer.observe(canvas)
    if (!reducedMotion) frameId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frameId)
      observer.disconnect()
    }
  }, dependencies)
}
