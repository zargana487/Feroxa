'use client'

import { useEffect, useRef } from 'react'

type CursorTrailProps = {
  color: string
}

type Particle = { x: number; y: number; life: number; size: number }

// Feroxy özelliği: imleci (veya parmağı) takip eden parıltılı iz.
export function CursorTrail({ color }: CursorTrailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const particles: Particle[] = []
    let frame = 0

    function resize() {
      if (!canvas) return
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    function onMove(event: PointerEvent) {
      for (let index = 0; index < 2; index += 1) {
        particles.push({
          x: event.clientX + (Math.random() - 0.5) * 8,
          y: event.clientY + (Math.random() - 0.5) * 8,
          life: 1,
          size: 2 + Math.random() * 4,
        })
      }
      if (particles.length > 120) particles.splice(0, particles.length - 120)
    }

    function draw() {
      if (!canvas || !context) return
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.fillStyle = color
      context.shadowColor = color
      context.shadowBlur = 12
      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index]
        particle.life -= 0.035
        if (particle.life <= 0) {
          particles.splice(index, 1)
          continue
        }
        context.globalAlpha = particle.life
        context.beginPath()
        context.arc(particle.x, particle.y, particle.size * particle.life, 0, Math.PI * 2)
        context.fill()
      }
      context.globalAlpha = 1
      frame = window.requestAnimationFrame(draw)
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove)
    frame = window.requestAnimationFrame(draw)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
    }
  }, [color])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-40" />
}
