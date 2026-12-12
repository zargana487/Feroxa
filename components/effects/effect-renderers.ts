import type { Renderer } from '@/components/effects/use-canvas-loop'
import {
  CUSTOM_EFFECT_ID,
  DEFAULT_CUSTOM_EFFECT,
  type CustomEffect,
  type CustomEffectShape,
  type ProfileEffectId,
} from '@/lib/effects'

const TAU = Math.PI * 2
const BASE_AREA = 1280 * 720
const NOOP_RENDERER: Renderer = { update() {}, draw() {} }
const BOLT_VISIBLE_SECONDS = 0.35
const MATRIX_GLYPHS = '01<>{}[]#$%&*+=/\\|ABCDEFGHJKLMNPQRSTUVWXYZ'
const MATRIX_FONT_SIZE = 12

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

// Particle counts follow the canvas area so mini previews and full-screen profiles look alike.
function scaledCount(base: number, width: number, height: number): number {
  const factor = Math.min(1.5, Math.max(0.35, (width * height) / BASE_AREA))
  return Math.round(base * factor)
}

export function createEffectRenderer(
  effect: ProfileEffectId,
  custom: CustomEffect | null,
  width: number,
  height: number,
): Renderer {
  switch (effect) {
    case 'fire':
      return createFire(width, height)
    case 'snow':
      return createSnow(width, height)
    case 'sakura':
      return createSakura(width, height)
    case 'blood-moon':
      return createBloodMoon(width, height)
    case 'glitch':
      return createMatrix(width, height)
    case 'radioactive':
      return createSpores(width, height)
    case 'cyber-blue':
      return createSynthwave(width, height)
    case 'lightning':
      return createLightning(width, height)
    case 'money-rain':
      return createMoneyRain(width, height)
    case 'meteor-shower':
      return createMeteors(width, height)
    case 'smoke':
      return createSmoke(width, height)
    case CUSTOM_EFFECT_ID:
      return createCustom(custom ?? DEFAULT_CUSTOM_EFFECT, width, height)
    default:
      return NOOP_RENDERER
  }
}

type Ember = { x: number; y: number; rise: number; size: number; life: number; age: number; phase: number }

function createFire(width: number, height: number): Renderer {
  let time = 0
  const spawnEmber = (fresh: boolean): Ember => ({
    x: rand(0, width),
    y: fresh ? rand(0, height) : height + 12,
    rise: rand(50, 120),
    size: rand(1.2, 3),
    life: rand(3, 6),
    age: fresh ? rand(0, 3) : 0,
    phase: rand(0, TAU),
  })
  const embers = Array.from({ length: scaledCount(90, width, height) }, () => spawnEmber(true))

  return {
    update(deltaSeconds) {
      time += deltaSeconds
      embers.forEach((ember, index) => {
        ember.age += deltaSeconds
        ember.y -= ember.rise * deltaSeconds
        // Two sine waves give each ember its own gusty wind drift.
        ember.x += (Math.sin(time * 1.7 + ember.phase) * 22 + Math.sin(time * 0.37) * 14) * deltaSeconds
        if (ember.y < -12 || ember.age > ember.life) embers[index] = spawnEmber(false)
      })
    },
    draw(context, canvasWidth, canvasHeight) {
      context.save()
      context.globalCompositeOperation = 'lighter'

      const haze = context.createLinearGradient(0, canvasHeight, 0, canvasHeight * 0.5)
      haze.addColorStop(0, 'rgba(234, 88, 12, 0.32)')
      haze.addColorStop(1, 'rgba(234, 88, 12, 0)')
      context.fillStyle = haze
      context.fillRect(0, canvasHeight * 0.5, canvasWidth, canvasHeight * 0.5)

      // Heat shimmer: faint wavy bands that move with time.
      for (let band = 0; band < 3; band++) {
        context.beginPath()
        for (let x = 0; x <= canvasWidth; x += 24) {
          const y = canvasHeight * (0.62 + band * 0.12) + Math.sin(x * 0.02 + time * 2 + band) * 6
          if (x === 0) context.moveTo(x, y)
          else context.lineTo(x, y)
        }
        context.strokeStyle = 'rgba(255, 170, 90, 0.06)'
        context.lineWidth = 10
        context.stroke()
      }

      for (const ember of embers) {
        const progress = clamp01(ember.age / ember.life)
        const alpha = Math.sin(progress * Math.PI)
        const color = progress < 0.35 ? '253, 224, 71' : progress < 0.7 ? '249, 115, 22' : '220, 38, 38'
        context.fillStyle = `rgba(${color}, ${alpha * 0.22})`
        context.beginPath()
        context.arc(ember.x, ember.y, ember.size * 3.2, 0, TAU)
        context.fill()
        context.fillStyle = `rgba(${color}, ${alpha})`
        context.beginPath()
        context.arc(ember.x, ember.y, ember.size, 0, TAU)
        context.fill()
      }
      context.restore()
    },
  }
}

type Flake = { x: number; y: number; radius: number; speed: number; sway: number; phase: number }
type SnowLayer = { flakes: Flake[]; alpha: number; soft: boolean }

function createSnow(width: number, height: number): Renderer {
  let time = 0
  const makeLayer = (
    count: number,
    radius: [number, number],
    speed: [number, number],
    sway: number,
    alpha: number,
    soft: boolean,
  ): SnowLayer => ({
    alpha,
    soft,
    flakes: Array.from({ length: scaledCount(count, width, height) }, () => ({
      x: rand(0, width),
      y: rand(0, height),
      radius: rand(radius[0], radius[1]),
      speed: rand(speed[0], speed[1]),
      sway,
      phase: rand(0, TAU),
    })),
  })
  // Far layers are small and sharp; the near layer is large, soft and faint, which reads as bokeh depth.
  const layers = [
    makeLayer(150, [0.8, 1.8], [22, 40], 6, 0.5, false),
    makeLayer(70, [1.6, 3.2], [45, 70], 12, 0.7, false),
    makeLayer(14, [8, 14], [85, 120], 18, 0.22, true),
  ]

  return {
    update(deltaSeconds) {
      time += deltaSeconds
      for (const layer of layers) {
        for (const flake of layer.flakes) {
          flake.y += flake.speed * deltaSeconds
          flake.x += Math.sin(time * 0.9 + flake.phase) * flake.sway * deltaSeconds
          if (flake.y > height + 16) {
            flake.y = -16
            flake.x = rand(0, width)
          }
        }
      }
    },
    draw(context) {
      for (const layer of layers) {
        for (const flake of layer.flakes) {
          if (layer.soft) {
            const glow = context.createRadialGradient(flake.x, flake.y, 0, flake.x, flake.y, flake.radius)
            glow.addColorStop(0, `rgba(255, 255, 255, ${layer.alpha})`)
            glow.addColorStop(0.55, `rgba(255, 255, 255, ${layer.alpha * 0.35})`)
            glow.addColorStop(1, 'rgba(255, 255, 255, 0)')
            context.fillStyle = glow
          } else {
            context.fillStyle = `rgba(255, 255, 255, ${layer.alpha})`
          }
          context.beginPath()
          context.arc(flake.x, flake.y, flake.radius, 0, TAU)
          context.fill()
        }
      }
    },
  }
}

type Petal = {
  x: number
  y: number
  size: number
  fall: number
  drift: number
  angle: number
  spin: number
  flip: number
  flipSpeed: number
  phase: number
}

function createSakura(width: number, height: number): Renderer {
  let time = 0
  const spawnPetal = (fresh: boolean): Petal => ({
    x: rand(0, width),
    y: fresh ? rand(0, height) : rand(-40, -10),
    size: rand(7, 13),
    fall: rand(35, 70),
    drift: rand(-20, 20),
    angle: rand(0, TAU),
    spin: rand(-1.2, 1.2),
    flip: rand(0, TAU),
    flipSpeed: rand(1.5, 3.5),
    phase: rand(0, TAU),
  })
  const petals = Array.from({ length: scaledCount(44, width, height) }, () => spawnPetal(true))

  return {
    update(deltaSeconds) {
      time += deltaSeconds
      petals.forEach((petal, index) => {
        petal.y += petal.fall * deltaSeconds
        petal.x += (petal.drift + Math.sin(time * 0.8 + petal.phase) * 25) * deltaSeconds
        petal.angle += petal.spin * deltaSeconds
        petal.flip += petal.flipSpeed * deltaSeconds
        if (petal.y > height + 20) petals[index] = spawnPetal(false)
      })
    },
    draw(context, canvasWidth, canvasHeight) {
      const light = context.createRadialGradient(canvasWidth / 2, 0, 0, canvasWidth / 2, 0, canvasHeight * 0.9)
      light.addColorStop(0, 'rgba(251, 207, 232, 0.2)')
      light.addColorStop(1, 'rgba(251, 207, 232, 0)')
      context.fillStyle = light
      context.fillRect(0, 0, canvasWidth, canvasHeight)

      for (const petal of petals) {
        context.save()
        context.translate(petal.x, petal.y)
        context.rotate(petal.angle)
        // Scaling the petal by cos(flip) fakes a 3D tumble as it turns over.
        context.scale(1, Math.abs(Math.cos(petal.flip)) * 0.85 + 0.15)
        context.fillStyle = `rgba(251, 207, 232, ${0.6 + 0.3 * Math.abs(Math.sin(petal.flip))})`
        context.beginPath()
        context.ellipse(0, 0, petal.size, petal.size * 0.6, 0, 0, TAU)
        context.fill()
        context.restore()
      }
    },
  }
}

type Cloud = { x: number; y: number; rx: number; ry: number; speed: number; alpha: number }

function createBloodMoon(width: number, height: number): Renderer {
  const moonX = width * 0.5
  const moonY = height * 0.24
  const moonRadius = Math.min(width, height) * 0.13
  const clouds: Cloud[] = Array.from({ length: 7 }, () => ({
    x: rand(-width * 0.2, width * 1.2),
    y: height * rand(0.3, 0.8),
    rx: rand(width * 0.18, width * 0.36),
    ry: rand(height * 0.05, height * 0.1),
    speed: rand(12, 26),
    alpha: rand(0.55, 0.9),
  }))

  return {
    update(deltaSeconds) {
      for (const cloud of clouds) {
        cloud.x -= cloud.speed * deltaSeconds
        if (cloud.x + cloud.rx < -20) cloud.x = width + cloud.rx
      }
    },
    draw(context, canvasWidth, canvasHeight) {
      const sky = context.createLinearGradient(0, 0, 0, canvasHeight)
      sky.addColorStop(0, '#1a0008')
      sky.addColorStop(0.9, '#000000')
      context.fillStyle = sky
      context.fillRect(0, 0, canvasWidth, canvasHeight)

      const glow = context.createRadialGradient(moonX, moonY, moonRadius * 0.8, moonX, moonY, moonRadius * 3.2)
      glow.addColorStop(0, 'rgba(220, 38, 38, 0.5)')
      glow.addColorStop(1, 'rgba(220, 38, 38, 0)')
      context.fillStyle = glow
      context.beginPath()
      context.arc(moonX, moonY, moonRadius * 3.2, 0, TAU)
      context.fill()

      const disk = context.createRadialGradient(
        moonX - moonRadius * 0.3,
        moonY - moonRadius * 0.3,
        0,
        moonX,
        moonY,
        moonRadius,
      )
      disk.addColorStop(0, '#fca5a5')
      disk.addColorStop(0.45, '#dc2626')
      disk.addColorStop(1, '#7f1d1d')
      context.fillStyle = disk
      context.beginPath()
      context.arc(moonX, moonY, moonRadius, 0, TAU)
      context.fill()

      for (const cloud of clouds) {
        context.save()
        context.translate(cloud.x, cloud.y)
        context.scale(1, cloud.ry / cloud.rx)
        const body = context.createRadialGradient(0, 0, 0, 0, 0, cloud.rx)
        body.addColorStop(0, `rgba(8, 0, 6, ${cloud.alpha})`)
        body.addColorStop(0.6, `rgba(8, 0, 6, ${cloud.alpha * 0.7})`)
        body.addColorStop(1, 'rgba(8, 0, 6, 0)')
        context.fillStyle = body
        context.beginPath()
        context.arc(0, 0, cloud.rx, 0, TAU)
        context.fill()
        context.restore()
      }
    },
  }
}

function createMatrix(width: number, height: number): Renderer {
  const columns = Math.ceil(width / MATRIX_FONT_SIZE)
  const trailLength = 8
  const heads = Array.from({ length: columns }, () => rand(-height, 0))
  const speeds = Array.from({ length: columns }, () => rand(60, 160))
  let time = 0
  let glitchUntil = 0
  let nextGlitch = rand(2.5, 5)

  return {
    update(deltaSeconds) {
      time += deltaSeconds
      for (let column = 0; column < columns; column++) {
        heads[column] += speeds[column] * deltaSeconds
        if (heads[column] - trailLength * MATRIX_FONT_SIZE > height) heads[column] = rand(-height * 0.5, 0)
      }
      if (time >= nextGlitch) {
        glitchUntil = time + 0.12
        nextGlitch = time + rand(2.5, 5)
      }
    },
    draw(context, canvasWidth, canvasHeight) {
      context.save()
      context.font = `${MATRIX_FONT_SIZE}px monospace`
      context.textBaseline = 'top'
      // During a glitch the columns are redrawn as red and cyan ghosts offset to the sides (chromatic aberration).
      const passes =
        time < glitchUntil
          ? [
              { offsetX: -4, color: '239, 68, 68' },
              { offsetX: 4, color: '34, 211, 238' },
              { offsetX: 0, color: '74, 222, 128' },
            ]
          : [{ offsetX: 0, color: '74, 222, 128' }]

      for (const pass of passes) {
        for (let column = 0; column < columns; column++) {
          for (let step = 0; step < trailLength; step++) {
            const y = heads[column] - step * MATRIX_FONT_SIZE
            if (y < -MATRIX_FONT_SIZE || y > canvasHeight) continue
            const alpha = step === 0 ? 1 : (1 - step / trailLength) * 0.6
            const glyph = MATRIX_GLYPHS.charAt(Math.floor(Math.random() * MATRIX_GLYPHS.length))
            context.fillStyle = `rgba(${pass.color}, ${alpha})`
            context.fillText(glyph, column * MATRIX_FONT_SIZE + pass.offsetX, y)
          }
        }
      }
      context.restore()
      void canvasWidth
    },
  }
}

type Spore = { x: number; y: number; radius: number; rise: number; drift: number; phase: number }

function createSpores(width: number, height: number): Renderer {
  let time = 0
  const spawnSpore = (fresh: boolean): Spore => ({
    x: rand(0, width),
    y: fresh ? rand(0, height) : height + 16,
    radius: rand(1.5, 3.5),
    rise: rand(18, 45),
    drift: rand(8, 22),
    phase: rand(0, TAU),
  })
  const spores = Array.from({ length: scaledCount(50, width, height) }, () => spawnSpore(true))

  return {
    update(deltaSeconds) {
      time += deltaSeconds
      spores.forEach((spore, index) => {
        spore.y -= spore.rise * deltaSeconds
        spore.x += Math.sin(time * 0.9 + spore.phase) * spore.drift * deltaSeconds
        if (spore.y < -16) spores[index] = spawnSpore(false)
      })
    },
    draw(context, canvasWidth, canvasHeight) {
      // Volumetric toxic fog: slow blobs of green light pooled along the bottom edge.
      for (let blob = 0; blob < 3; blob++) {
        const x = canvasWidth * (0.25 + blob * 0.25) + Math.sin(time * 0.2 + blob) * 40
        const fog = context.createRadialGradient(x, canvasHeight + 40, 0, x, canvasHeight + 40, canvasWidth * 0.45)
        fog.addColorStop(0, 'rgba(132, 204, 22, 0.22)')
        fog.addColorStop(1, 'rgba(132, 204, 22, 0)')
        context.fillStyle = fog
        context.fillRect(0, 0, canvasWidth, canvasHeight)
      }

      context.save()
      context.globalCompositeOperation = 'lighter'
      for (const spore of spores) {
        const glow = context.createRadialGradient(spore.x, spore.y, 0, spore.x, spore.y, spore.radius * 4)
        glow.addColorStop(0, 'rgba(190, 242, 100, 0.75)')
        glow.addColorStop(0.25, 'rgba(132, 204, 22, 0.35)')
        glow.addColorStop(1, 'rgba(132, 204, 22, 0)')
        context.fillStyle = glow
        context.beginPath()
        context.arc(spore.x, spore.y, spore.radius * 4, 0, TAU)
        context.fill()
        context.fillStyle = 'rgba(236, 252, 203, 0.9)'
        context.beginPath()
        context.arc(spore.x, spore.y, spore.radius * 0.8, 0, TAU)
        context.fill()
      }
      context.restore()
    },
  }
}

function createSynthwave(width: number, height: number): Renderer {
  let time = 0
  return {
    update(deltaSeconds) {
      time += deltaSeconds
    },
    draw(context, canvasWidth, canvasHeight) {
      const horizon = canvasHeight * 0.56
      const sky = context.createLinearGradient(0, 0, 0, canvasHeight)
      sky.addColorStop(0, '#020617')
      sky.addColorStop(0.56, '#0b1d3a')
      sky.addColorStop(1, '#020617')
      context.fillStyle = sky
      context.fillRect(0, 0, canvasWidth, canvasHeight)

      const sunGlow = context.createRadialGradient(canvasWidth / 2, horizon, 0, canvasWidth / 2, horizon, canvasHeight * 0.4)
      sunGlow.addColorStop(0, 'rgba(34, 211, 238, 0.2)')
      sunGlow.addColorStop(1, 'rgba(34, 211, 238, 0)')
      context.fillStyle = sunGlow
      context.fillRect(0, 0, canvasWidth, canvasHeight)

      context.strokeStyle = 'rgba(34, 211, 238, 0.45)'
      context.lineWidth = 1.2
      // Horizontal rows scroll toward the viewer and spread out as they approach.
      const rows = 14
      const scroll = (time * 0.35) % 1
      for (let row = 0; row <= rows; row++) {
        const progress = (row + scroll) / rows
        const y = horizon + (canvasHeight - horizon) * progress * progress
        if (y > canvasHeight) continue
        context.beginPath()
        context.moveTo(0, y)
        context.lineTo(canvasWidth, y)
        context.stroke()
      }
      // Vertical lines converge at the vanishing point on the horizon.
      for (let line = -12; line <= 12; line++) {
        context.beginPath()
        context.moveTo(canvasWidth / 2, horizon)
        context.lineTo(canvasWidth / 2 + line * canvasWidth * 0.09, canvasHeight)
        context.stroke()
      }

      for (let beam = 0; beam < 5; beam++) {
        const x = canvasWidth * (0.12 + beam * 0.19)
        const pulse = 0.5 + 0.5 * Math.sin(time * 2 + beam * 1.3)
        const shaft = context.createLinearGradient(0, horizon - canvasHeight * 0.35, 0, horizon)
        shaft.addColorStop(0, 'rgba(34, 211, 238, 0)')
        shaft.addColorStop(1, `rgba(34, 211, 238, ${0.12 + pulse * 0.22})`)
        context.fillStyle = shaft
        context.fillRect(x - 3, horizon - canvasHeight * 0.35, 6, canvasHeight * 0.35)
      }
      void height
    },
  }
}

type Segment = { x1: number; y1: number; x2: number; y2: number }
type Star = { x: number; y: number; radius: number; phase: number }

function createLightning(width: number, height: number): Renderer {
  const stars: Star[] = Array.from({ length: scaledCount(90, width, height) }, () => ({
    x: rand(0, width),
    y: rand(0, height * 0.7),
    radius: rand(0.4, 1.2),
    phase: rand(0, TAU),
  }))
  let time = 0
  let nextStrike = rand(0.8, 2)
  let boltAge = Number.POSITIVE_INFINITY
  let flash = 0
  let segments: Segment[] = []

  // Midpoint displacement turns one straight line into a jagged bolt.
  function subdivide(x1: number, y1: number, x2: number, y2: number, depth: number): Segment[] {
    if (depth === 0) return [{ x1, y1, x2, y2 }]
    const spread = Math.hypot(x2 - x1, y2 - y1) * 0.22
    const midX = (x1 + x2) / 2 + rand(-spread, spread)
    const midY = (y1 + y2) / 2
    return [...subdivide(x1, y1, midX, midY, depth - 1), ...subdivide(midX, midY, x2, y2, depth - 1)]
  }

  function buildStrike(canvasWidth: number, canvasHeight: number): Segment[] {
    const startX = rand(canvasWidth * 0.15, canvasWidth * 0.85)
    const main = subdivide(
      startX,
      -10,
      startX + rand(-canvasWidth * 0.12, canvasWidth * 0.12),
      canvasHeight * rand(0.6, 0.9),
      6,
    )
    const fork = main[Math.floor(rand(main.length * 0.3, main.length * 0.7))]
    if (fork && Math.random() < 0.6) {
      main.push(...subdivide(fork.x2, fork.y2, fork.x2 + rand(-120, 120), fork.y2 + rand(90, 200), 4))
    }
    return main
  }

  return {
    update(deltaSeconds) {
      time += deltaSeconds
      nextStrike -= deltaSeconds
      if (nextStrike <= 0) {
        segments = buildStrike(width, height)
        boltAge = 0
        flash = 1
        nextStrike = rand(2, 4.5)
      }
      boltAge += deltaSeconds
      flash *= Math.exp(-deltaSeconds * 4)
    },
    draw(context, canvasWidth, canvasHeight) {
      const sky = context.createLinearGradient(0, 0, 0, canvasHeight)
      sky.addColorStop(0, '#05030d')
      sky.addColorStop(1, '#000000')
      context.fillStyle = sky
      context.fillRect(0, 0, canvasWidth, canvasHeight)

      for (const star of stars) {
        const alpha = 0.3 + 0.5 * Math.abs(Math.sin(time * 1.3 + star.phase))
        context.fillStyle = `rgba(226, 232, 240, ${alpha})`
        context.beginPath()
        context.arc(star.x, star.y, star.radius, 0, TAU)
        context.fill()
      }

      if (flash > 0.01) {
        context.fillStyle = `rgba(196, 181, 253, ${flash * 0.22})`
        context.fillRect(0, 0, canvasWidth, canvasHeight)
      }

      if (boltAge < BOLT_VISIBLE_SECONDS) {
        const alpha = 1 - boltAge / BOLT_VISIBLE_SECONDS
        context.beginPath()
        for (const segment of segments) {
          context.moveTo(segment.x1, segment.y1)
          context.lineTo(segment.x2, segment.y2)
        }
        context.lineCap = 'round'
        context.strokeStyle = `rgba(167, 139, 250, ${alpha * 0.5})`
        context.lineWidth = 7
        context.stroke()
        context.strokeStyle = `rgba(255, 255, 255, ${alpha})`
        context.lineWidth = 1.8
        context.stroke()
      }
    },
  }
}

type Note = { x: number; y: number; fall: number; sway: number; phase: number; flip: number; flipSpeed: number }

function createMoneyRain(width: number, height: number): Renderer {
  let time = 0
  const spawnNote = (fresh: boolean): Note => ({
    x: rand(0, width),
    y: fresh ? rand(0, height) : rand(-60, -20),
    fall: rand(40, 80),
    sway: rand(15, 35),
    phase: rand(0, TAU),
    flip: rand(0, TAU),
    flipSpeed: rand(1.5, 3),
  })
  const notes = Array.from({ length: scaledCount(30, width, height) }, () => spawnNote(true))

  return {
    update(deltaSeconds) {
      time += deltaSeconds
      notes.forEach((note, index) => {
        note.y += note.fall * deltaSeconds
        note.x += Math.sin(time * 0.9 + note.phase) * note.sway * deltaSeconds
        note.flip += note.flipSpeed * deltaSeconds
        if (note.y > height + 40) notes[index] = spawnNote(false)
      })
    },
    draw(context, canvasWidth, canvasHeight) {
      const glow = context.createRadialGradient(canvasWidth / 2, 0, 0, canvasWidth / 2, 0, canvasHeight * 0.8)
      glow.addColorStop(0, 'rgba(34, 197, 94, 0.15)')
      glow.addColorStop(1, 'rgba(34, 197, 94, 0)')
      context.fillStyle = glow
      context.fillRect(0, 0, canvasWidth, canvasHeight)

      for (const note of notes) {
        context.save()
        context.translate(note.x, note.y)
        context.rotate(Math.sin(note.phase + time) * 0.4)
        // Scaling by cos(flip) makes each banknote flutter as it falls.
        context.scale(1, Math.abs(Math.cos(note.flip)) * 0.8 + 0.2)
        context.fillStyle = 'rgba(22, 101, 52, 0.92)'
        context.fillRect(-20, -10, 40, 20)
        context.strokeStyle = 'rgba(134, 239, 172, 0.85)'
        context.lineWidth = 1
        context.strokeRect(-17, -7, 34, 14)
        context.strokeStyle = 'rgba(187, 247, 208, 0.9)'
        context.beginPath()
        context.arc(0, 0, 4.5, 0, TAU)
        context.stroke()
        context.restore()
      }
    },
  }
}

type Meteor = { x: number; y: number; vx: number; vy: number; length: number; age: number; life: number }

function createMeteors(width: number, height: number): Renderer {
  const stars: Star[] = Array.from({ length: scaledCount(160, width, height) }, () => ({
    x: rand(0, width),
    y: rand(0, height),
    radius: rand(0.3, 1.3),
    phase: rand(0, TAU),
  }))
  const meteors: Meteor[] = []
  let time = 0
  let nextSpawn = rand(0.5, 1.5)

  return {
    update(deltaSeconds) {
      time += deltaSeconds
      nextSpawn -= deltaSeconds
      if (nextSpawn <= 0) {
        const speed = rand(600, 900)
        meteors.push({
          x: rand(width * 0.5, width * 1.1),
          y: rand(-height * 0.2, height * 0.3),
          vx: -speed * 0.8,
          vy: speed * 0.6,
          length: rand(120, 220),
          age: 0,
          life: rand(1.2, 2),
        })
        nextSpawn = rand(0.9, 2.4)
      }
      for (const meteor of meteors) {
        meteor.x += meteor.vx * deltaSeconds
        meteor.y += meteor.vy * deltaSeconds
        meteor.age += deltaSeconds
      }
      const alive = meteors.filter((meteor) => meteor.age < meteor.life)
      meteors.splice(0, meteors.length, ...alive)
    },
    draw(context, canvasWidth, canvasHeight) {
      const sky = context.createLinearGradient(0, 0, 0, canvasHeight)
      sky.addColorStop(0, '#02030a')
      sky.addColorStop(1, '#0b1026')
      context.fillStyle = sky
      context.fillRect(0, 0, canvasWidth, canvasHeight)

      for (const star of stars) {
        const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.5 + star.phase))
        context.fillStyle = `rgba(226, 232, 240, ${alpha})`
        context.beginPath()
        context.arc(star.x, star.y, star.radius, 0, TAU)
        context.fill()
      }

      for (const meteor of meteors) {
        const magnitude = Math.hypot(meteor.vx, meteor.vy)
        const tailX = meteor.x - (meteor.vx / magnitude) * meteor.length
        const tailY = meteor.y - (meteor.vy / magnitude) * meteor.length
        const fade = 1 - meteor.age / meteor.life
        const trail = context.createLinearGradient(tailX, tailY, meteor.x, meteor.y)
        trail.addColorStop(0, 'rgba(224, 242, 254, 0)')
        trail.addColorStop(1, `rgba(224, 242, 254, ${0.95 * fade})`)
        context.strokeStyle = trail
        context.lineWidth = 2
        context.beginPath()
        context.moveTo(tailX, tailY)
        context.lineTo(meteor.x, meteor.y)
        context.stroke()
        context.fillStyle = `rgba(255, 255, 255, ${0.9 * fade})`
        context.beginPath()
        context.arc(meteor.x, meteor.y, 3, 0, TAU)
        context.fill()
      }
    },
  }
}

type Plume = {
  baseX: number
  baseY: number
  ampX: number
  ampY: number
  frequency: number
  phase: number
  size: number
  alpha: number
}

function createSmoke(width: number, height: number): Renderer {
  // One soft radial sprite is drawn many times; it is far cheaper than gradients per plume.
  const sprite = document.createElement('canvas')
  sprite.width = 256
  sprite.height = 256
  const spriteContext = sprite.getContext('2d')
  if (spriteContext) {
    const gradient = spriteContext.createRadialGradient(128, 128, 0, 128, 128, 128)
    gradient.addColorStop(0, 'rgba(148, 163, 184, 0.9)')
    gradient.addColorStop(0.5, 'rgba(100, 116, 139, 0.35)')
    gradient.addColorStop(1, 'rgba(71, 85, 105, 0)')
    spriteContext.fillStyle = gradient
    spriteContext.fillRect(0, 0, 256, 256)
  }

  const plumes: Plume[] = Array.from({ length: scaledCount(14, width, height) }, () => ({
    baseX: rand(0, width),
    baseY: rand(0, height),
    ampX: rand(width * 0.04, width * 0.12),
    ampY: rand(height * 0.05, height * 0.15),
    frequency: rand(0.05, 0.18),
    phase: rand(0, TAU),
    size: rand(width * 0.35, width * 0.7),
    alpha: rand(0.1, 0.22),
  }))
  let time = 0

  return {
    update(deltaSeconds) {
      time += deltaSeconds
    },
    draw(context, canvasWidth, canvasHeight) {
      context.fillStyle = 'rgba(2, 6, 23, 0.35)'
      context.fillRect(0, 0, canvasWidth, canvasHeight)
      for (const plume of plumes) {
        const x = plume.baseX + Math.sin(time * plume.frequency * TAU + plume.phase) * plume.ampX
        const y = plume.baseY + Math.cos(time * plume.frequency * TAU * 0.7 + plume.phase) * plume.ampY
        context.globalAlpha = plume.alpha * (0.8 + 0.2 * Math.sin(time + plume.phase))
        context.drawImage(sprite, x - plume.size / 2, y - plume.size / 2, plume.size, plume.size)
      }
      context.globalAlpha = 1
      void height
    },
  }
}

type CustomParticle = {
  x: number
  y: number
  velocityX: number
  velocityY: number
  size: number
  angle: number
  spin: number
  flip: number
  flipSpeed: number
  phase: number
  glyph: number
  glyphTimer: number
}

const CUSTOM_SIZE_RANGE: Record<CustomEffectShape, [number, number]> = {
  sparks: [1, 2.5],
  snow: [1.5, 4],
  stars: [3, 6],
  hearts: [5, 9],
  matrix: [MATRIX_FONT_SIZE, MATRIX_FONT_SIZE],
  petals: [5, 9],
}

function createCustom(config: CustomEffect, width: number, height: number): Renderer {
  const [minSize, maxSize] = CUSTOM_SIZE_RANGE[config.shape]
  const rising = config.shape === 'sparks'
  const rgb = hexToRgb(config.color)
  let time = 0

  const spawn = (fresh: boolean): CustomParticle => ({
    x: rand(0, width),
    y: fresh ? rand(0, height) : rising ? height + 12 : -12,
    velocityX: rand(-15, 15),
    velocityY: (rising ? -1 : 1) * rand(30, 70),
    size: rand(minSize, maxSize),
    angle: rand(0, TAU),
    spin: rand(-1, 1),
    flip: rand(0, TAU),
    flipSpeed: rand(1.5, 3.5),
    phase: rand(0, TAU),
    glyph: 0,
    glyphTimer: 0,
  })
  const particles = Array.from({ length: scaledCount(config.density, width, height) }, () => spawn(true))

  return {
    update(deltaSeconds) {
      time += deltaSeconds
      particles.forEach((particle, index) => {
        particle.y += particle.velocityY * config.speed * deltaSeconds
        particle.x += (particle.velocityX + Math.sin(time + particle.phase) * 12) * config.speed * deltaSeconds
        particle.angle += particle.spin * deltaSeconds
        particle.flip += particle.flipSpeed * deltaSeconds
        particle.glyphTimer -= deltaSeconds
        if (particle.glyphTimer <= 0) {
          particle.glyph = Math.floor(Math.random() * MATRIX_GLYPHS.length)
          particle.glyphTimer = rand(0.1, 0.4)
        }
        const offscreen = rising ? particle.y < -12 : particle.y > height + 12
        if (offscreen) particles[index] = spawn(false)
      })
    },
    draw(context) {
      context.save()
      context.font = `${MATRIX_FONT_SIZE}px monospace`
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      context.globalCompositeOperation = rising ? 'lighter' : 'source-over'
      for (const particle of particles) {
        const alpha = 0.45 + 0.55 * Math.abs(Math.sin(particle.flip))
        context.fillStyle = `rgba(${rgb}, ${alpha})`
        context.strokeStyle = `rgba(${rgb}, ${alpha})`
        drawCustomShape(context, config.shape, particle)
      }
      context.restore()
    },
  }
}

function drawCustomShape(context: CanvasRenderingContext2D, shape: CustomEffectShape, particle: CustomParticle) {
  switch (shape) {
    case 'sparks':
      context.lineWidth = particle.size
      context.lineCap = 'round'
      context.beginPath()
      context.moveTo(particle.x, particle.y)
      context.lineTo(particle.x, particle.y + 10 + particle.size * 2)
      context.stroke()
      return
    case 'snow':
      context.beginPath()
      context.arc(particle.x, particle.y, particle.size, 0, TAU)
      context.fill()
      return
    case 'stars':
      drawStar(context, particle.x, particle.y, particle.size * 1.8, particle.size * 0.7, particle.angle)
      return
    case 'hearts':
      context.save()
      context.translate(particle.x, particle.y)
      context.rotate(Math.sin(particle.angle) * 0.3)
      drawHeart(context, particle.size)
      context.restore()
      return
    case 'matrix':
      context.fillText(MATRIX_GLYPHS.charAt(particle.glyph), particle.x, particle.y)
      return
    case 'petals':
      context.save()
      context.translate(particle.x, particle.y)
      context.rotate(particle.angle)
      context.scale(1, Math.abs(Math.cos(particle.flip)) * 0.8 + 0.2)
      context.beginPath()
      context.ellipse(0, 0, particle.size * 1.4, particle.size, 0, 0, TAU)
      context.fill()
      context.restore()
      return
  }
}

function drawStar(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  outer: number,
  inner: number,
  rotation: number,
) {
  context.beginPath()
  for (let point = 0; point < 10; point++) {
    const radius = point % 2 === 0 ? outer : inner
    const angle = rotation + (point * Math.PI) / 5
    const px = x + Math.cos(angle) * radius
    const py = y + Math.sin(angle) * radius
    if (point === 0) context.moveTo(px, py)
    else context.lineTo(px, py)
  }
  context.closePath()
  context.fill()
}

// Origin is the heart's center; `size` is its half-width.
function drawHeart(context: CanvasRenderingContext2D, size: number) {
  context.beginPath()
  context.moveTo(0, size * 0.35)
  context.bezierCurveTo(0, -size * 0.3, -size, -size * 0.3, -size, size * 0.2)
  context.bezierCurveTo(-size, size * 0.7, 0, size * 0.9, 0, size * 1.3)
  context.bezierCurveTo(0, size * 0.9, size, size * 0.7, size, size * 0.2)
  context.bezierCurveTo(size, -size * 0.3, 0, -size * 0.3, 0, size * 0.35)
  context.fill()
}

function hexToRgb(hex: string): string {
  const value = Number.parseInt(hex.slice(1), 16)
  return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`
}
