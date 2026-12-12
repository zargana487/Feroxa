import type { Renderer } from '@/components/effects/use-canvas-loop'
import type { AnimatedBackdropKind } from '@/lib/backgrounds'

const TAU = Math.PI * 2
// Shaders run on a low-resolution buffer; the browser smooths it up to full size, which keeps per-pixel math affordable.
const PIXEL_SCALE = 5
const GRAIN_SIZE = 128
const RAIN_LIGHT_COLORS = ['255, 170, 80', '120, 200, 255', '255, 90, 160']

type ShaderKind = Exclude<AnimatedBackdropKind, 'rain'>
type Shader = (px: number, py: number, time: number, out: number[]) => void

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

export function createBackdropRenderer(kind: AnimatedBackdropKind, width: number, height: number): Renderer {
  if (kind === 'rain') return createRain(width, height)
  return createShaderBackdrop(kind, width, height)
}

function hash(x: number, y: number): number {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return value - Math.floor(value)
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy)
  const b = hash(ix + 1, iy)
  const c = hash(ix, iy + 1)
  const d = hash(ix + 1, iy + 1)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

// Four octaves of value noise: soft, organic shapes for clouds, curtains and molten rock.
function fbm(x: number, y: number): number {
  let value = 0
  let amplitude = 0.5
  let frequency = 1
  for (let octave = 0; octave < 4; octave++) {
    value += amplitude * valueNoise(x * frequency, y * frequency)
    frequency *= 2
    amplitude *= 0.5
  }
  return value
}

const SHADERS: Record<ShaderKind, Shader> = {
  aurora: (px, py, time, out) => {
    const wave = Math.sin(px * 4 + time * 0.35 + Math.sin(py * 2.5 - time * 0.25) * 1.6)
    const bandCenter = 0.38 + 0.1 * Math.sin(px * 2.2 + time * 0.15)
    const band = Math.exp(-(((py - bandCenter) * 4.5) ** 2))
    const curtain = Math.max(0, wave) * band * (0.55 + 0.45 * fbm(px * 2.5, py * 1.5 + time * 0.08))
    const mix = 0.5 + 0.5 * Math.sin(px * 1.7 + time * 0.12)
    // Emerald blends into violet across the sky.
    out[0] = 3 + curtain * (16 * (1 - mix) + 139 * mix)
    out[1] = 5 + curtain * (185 * (1 - mix) + 92 * mix)
    out[2] = 12 + curtain * (129 * (1 - mix) + 246 * mix)
  },
  lava: (px, py, time, out) => {
    const noise = fbm(px * 3.2, py * 3.2 + time * 0.04)
    // Cracks are where a sine wave crosses zero; the glow pulses along them.
    const ridge = 1 - Math.min(1, Math.abs(Math.sin(noise * 9 + time * 0.5)))
    const crack = ridge ** 7 * (0.7 + 0.3 * Math.sin(time * 1.8 + noise * 6))
    const rock = 14 + noise * 26
    out[0] = rock + crack * 255
    out[1] = rock * 0.55 + crack * (110 + 60 * Math.sin(time * 0.9 + noise * 4))
    out[2] = rock * 0.5 + crack * 25
  },
  nebula: (px, py, time, out) => {
    const angle = time * 0.02
    const qx = Math.cos(angle) * px - Math.sin(angle) * py
    const qy = Math.sin(angle) * px + Math.cos(angle) * py
    const density = Math.max(0, fbm(qx * 2.2, qy * 2.2) * 1.25 - 0.2) ** 1.6
    const tint = fbm(qx * 4.5 + 7.1, qy * 4.5 - 3.3)
    out[0] = 4 + density * (88 * (1 - tint) + 14 * tint) * 1.5
    out[1] = 4 + density * (28 * (1 - tint) + 116 * tint) * 1.5
    out[2] = 12 + density * (135 * (1 - tint) + 144 * tint) * 1.5
  },
}

type Star = { x: number; y: number; radius: number; phase: number }

function createStars(width: number, height: number, count: number): Star[] {
  return Array.from({ length: count }, () => ({
    x: rand(0, width),
    y: rand(0, height),
    radius: rand(0.3, 1.4),
    phase: rand(0, TAU),
  }))
}

function createShaderBackdrop(kind: ShaderKind, width: number, height: number): Renderer {
  const bufferWidth = Math.max(1, Math.ceil(width / PIXEL_SCALE))
  const bufferHeight = Math.max(1, Math.ceil(height / PIXEL_SCALE))
  const buffer = document.createElement('canvas')
  buffer.width = bufferWidth
  buffer.height = bufferHeight
  const bufferContext = buffer.getContext('2d')
  const image = bufferContext?.createImageData(bufferWidth, bufferHeight)
  const shade = SHADERS[kind]
  const stars = kind === 'nebula' ? createStars(width, height, 120) : []
  const grain = createGrainTile()
  const out = [0, 0, 0]
  let time = 0

  return {
    update(deltaSeconds) {
      time += deltaSeconds
    },
    draw(context, canvasWidth, canvasHeight) {
      if (bufferContext && image) {
        const data = image.data
        const aspect = canvasWidth / canvasHeight
        for (let y = 0; y < bufferHeight; y++) {
          for (let x = 0; x < bufferWidth; x++) {
            shade((x / bufferWidth) * aspect, y / bufferHeight, time, out)
            const index = (y * bufferWidth + x) * 4
            data[index] = out[0]
            data[index + 1] = out[1]
            data[index + 2] = out[2]
            data[index + 3] = 255
          }
        }
        bufferContext.putImageData(image, 0, 0)
        context.imageSmoothingEnabled = true
        context.drawImage(buffer, 0, 0, canvasWidth, canvasHeight)
      }
      drawStars(context, stars, time)
      drawGrain(context, canvasWidth, canvasHeight, grain)
    },
  }
}

function drawStars(context: CanvasRenderingContext2D, stars: Star[], time: number) {
  for (const star of stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.4 + star.phase))
    context.fillStyle = `rgba(241, 245, 249, ${alpha})`
    context.beginPath()
    context.arc(star.x, star.y, star.radius, 0, TAU)
    context.fill()
  }
}

type GrainTile = { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D | null }

function createGrainTile(): GrainTile {
  const canvas = document.createElement('canvas')
  canvas.width = GRAIN_SIZE
  canvas.height = GRAIN_SIZE
  return { canvas, context: canvas.getContext('2d') }
}

// Film grain: random light and dark specks with low alpha, re-rolled every frame and tiled over the backdrop.
function drawGrain(context: CanvasRenderingContext2D, width: number, height: number, grain: GrainTile) {
  const tile = grain.context
  if (!tile) return
  const image = tile.createImageData(GRAIN_SIZE, GRAIN_SIZE)
  for (let index = 0; index < image.data.length; index += 4) {
    const shade = Math.random() < 0.5 ? 255 : 0
    image.data[index] = shade
    image.data[index + 1] = shade
    image.data[index + 2] = shade
    image.data[index + 3] = Math.random() * 40
  }
  tile.putImageData(image, 0, 0)
  const pattern = context.createPattern(grain.canvas, 'repeat')
  if (!pattern) return
  context.save()
  context.fillStyle = pattern
  context.fillRect(0, 0, width, height)
  context.restore()
}

type Drop = { x: number; y: number; speed: number; radius: number; sway: number; phase: number }
type Light = { x: number; y: number; radius: number; color: string; phase: number }

// Night rain: blurred street lights (bokeh) behind droplets sliding down glass.
function createRain(width: number, height: number): Renderer {
  const minSide = Math.min(width, height)
  const lights: Light[] = Array.from({ length: 18 }, (_, index) => ({
    x: rand(0, width),
    y: rand(height * 0.45, height * 0.95),
    radius: rand(minSide * 0.03, minSide * 0.09),
    color: RAIN_LIGHT_COLORS[index % RAIN_LIGHT_COLORS.length],
    phase: rand(0, TAU),
  }))
  const spawnDrop = (fresh: boolean): Drop => ({
    x: rand(0, width),
    y: fresh ? rand(0, height) : rand(-30, -5),
    speed: rand(30, 90),
    radius: rand(1.2, 3),
    sway: rand(4, 14),
    phase: rand(0, TAU),
  })
  const drops = Array.from({ length: 90 }, () => spawnDrop(true))
  let time = 0

  return {
    update(deltaSeconds) {
      time += deltaSeconds
      drops.forEach((drop, index) => {
        drop.y += drop.speed * deltaSeconds
        drop.x += Math.sin(time * 2 + drop.phase) * drop.sway * deltaSeconds
        if (drop.y > height + 10) drops[index] = spawnDrop(false)
      })
    },
    draw(context, canvasWidth, canvasHeight) {
      const sky = context.createLinearGradient(0, 0, 0, canvasHeight)
      sky.addColorStop(0, '#0b1220')
      sky.addColorStop(1, '#020308')
      context.fillStyle = sky
      context.fillRect(0, 0, canvasWidth, canvasHeight)

      context.save()
      context.globalCompositeOperation = 'lighter'
      for (const light of lights) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 0.7 + light.phase)
        const glow = context.createRadialGradient(light.x, light.y, 0, light.x, light.y, light.radius)
        glow.addColorStop(0, `rgba(${light.color}, ${0.28 + pulse * 0.12})`)
        glow.addColorStop(1, `rgba(${light.color}, 0)`)
        context.fillStyle = glow
        context.beginPath()
        context.arc(light.x, light.y, light.radius, 0, TAU)
        context.fill()
      }
      context.restore()

      for (const drop of drops) {
        context.fillStyle = 'rgba(200, 220, 255, 0.18)'
        context.beginPath()
        context.ellipse(drop.x, drop.y, drop.radius * 0.8, drop.radius * 1.4, 0, 0, TAU)
        context.fill()
        context.fillStyle = 'rgba(255, 255, 255, 0.55)'
        context.beginPath()
        context.arc(drop.x - drop.radius * 0.3, drop.y - drop.radius * 0.4, drop.radius * 0.3, 0, TAU)
        context.fill()
      }

      const grain = createGrainTile()
      drawGrain(context, canvasWidth, canvasHeight, grain)
    },
  }
}
