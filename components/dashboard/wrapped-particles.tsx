'use client'

import { useEffect, useRef } from 'react'

const PARTICLE_COUNT = 70
const PARTICLE_COLORS = ['#e879f9', '#22d3ee', '#fafafa']

type Particle = {
  x: number
  y: number
  radius: number
  speed: number
  drift: number
  color: string
}

function createParticle(width: number, height: number): Particle {
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    radius: 0.8 + Math.random() * 2.2,
    speed: 0.2 + Math.random() * 0.8,
    drift: (Math.random() - 0.5) * 0.4,
    color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)],
  }
}

export function WrappedParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let particles: Particle[] = []
    let frame = 0

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect()
      const ratio = window.devicePixelRatio || 1
      canvas.width = width * ratio
      canvas.height = height * ratio
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      particles = Array.from({ length: PARTICLE_COUNT }, () => createParticle(width, height))
    }

    const paint = () => {
      const { width, height } = canvas.getBoundingClientRect()
      context.clearRect(0, 0, width, height)
      for (const particle of particles) {
        context.beginPath()
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2)
        context.fillStyle = particle.color
        context.shadowColor = particle.color
        context.shadowBlur = 12
        context.fill()
      }
    }

    const step = () => {
      const { width, height } = canvas.getBoundingClientRect()
      for (const particle of particles) {
        particle.y -= particle.speed
        particle.x += particle.drift
        if (particle.y < -4) {
          particle.y = height + 4
          particle.x = Math.random() * width
        }
      }
      paint()
      frame = requestAnimationFrame(step)
    }

    const handleResize = () => {
      resize()
      if (reduceMotion) paint()
    }

    resize()
    if (reduceMotion) paint()
    else frame = requestAnimationFrame(step)

    window.addEventListener('resize', handleResize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
}
