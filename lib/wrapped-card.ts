import { getSocialPlatform } from '@/lib/social-platforms'
import { WRAPPED_YEAR, type WrappedStats } from '@/lib/wrapped'

const CARD_WIDTH = 1080
const CARD_HEIGHT = 1350
const TEXT_LEFT = 120
const TEXT_WIDTH = CARD_WIDTH - TEXT_LEFT * 2

const COLORS = {
  background: '#09090b',
  text: '#fafafa',
  muted: '#a1a1aa',
  accent: '#e879f9',
  accentAlt: '#22d3ee',
}

export type WrappedHighlight = { label: string; value: string }

export function wrappedHighlights(stats: WrappedStats): WrappedHighlight[] {
  const platform = stats.topLink ? getSocialPlatform(stats.topLink.platform) : undefined
  return [
    { label: 'Profil görüntülenmesi', value: stats.profileViews.toLocaleString('tr-TR') },
    {
      label: 'Sıralama',
      value: stats.topPercent !== null ? `En popüler %${stats.topPercent}` : 'Yeni başlıyor',
    },
    {
      label: 'En çok tıklanan',
      value: platform && stats.topLink
        ? `${platform.label} · ${stats.topLink.clicks.toLocaleString('tr-TR')}`
        : 'Henüz yok',
    },
    {
      label: 'En çok dinlenen',
      value: stats.song ? `${stats.song.title} · ${stats.song.plays.toLocaleString('tr-TR')}` : 'Müzik yok',
    },
    { label: 'Favori efekt', value: stats.effect?.label ?? 'Seçilmedi' },
  ]
}

function fitText(context: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (context.measureText(text).width <= maxWidth) return text
  let trimmed = text
  while (trimmed.length > 1 && context.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1)
  }
  return `${trimmed}…`
}

function drawLine(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  font: string,
  color: string,
  maxWidth = TEXT_WIDTH,
): void {
  context.font = font
  context.fillStyle = color
  context.fillText(fitText(context, text, maxWidth), x, y)
}

function drawCard(context: CanvasRenderingContext2D, stats: WrappedStats): void {
  context.fillStyle = COLORS.background
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)

  context.lineWidth = 6
  context.strokeStyle = COLORS.accent
  context.strokeRect(48, 48, CARD_WIDTH - 96, CARD_HEIGHT - 96)
  context.lineWidth = 2
  context.strokeStyle = COLORS.accentAlt
  context.strokeRect(72, 72, CARD_WIDTH - 144, CARD_HEIGHT - 144)

  context.textAlign = 'left'
  context.textBaseline = 'top'

  drawLine(context, `FEROXABOT ${WRAPPED_YEAR}`, TEXT_LEFT, 130, '600 44px sans-serif', COLORS.accentAlt)
  drawLine(context, `@${stats.username}`, TEXT_LEFT, 200, 'bold 72px sans-serif', COLORS.text)
  drawLine(context, stats.profileViews.toLocaleString('tr-TR'), TEXT_LEFT, 380, 'bold 180px sans-serif', COLORS.accent)
  drawLine(context, 'profil görüntülenmesi', TEXT_LEFT, 580, '40px sans-serif', COLORS.muted)
  drawLine(
    context,
    stats.topPercent !== null ? `En popüler %${stats.topPercent} içindesin!` : 'Profilin keşfedilmeye yeni başlıyor',
    TEXT_LEFT,
    660,
    'bold 56px sans-serif',
    COLORS.text,
  )

  wrappedHighlights(stats).forEach((highlight, index) => {
    const y = 820 + index * 96
    drawLine(context, highlight.label.toUpperCase(), TEXT_LEFT, y, '28px sans-serif', COLORS.muted)
    drawLine(context, highlight.value, TEXT_LEFT, y + 36, 'bold 40px sans-serif', COLORS.text)
  })

  drawLine(context, 'feroxabot.com', TEXT_LEFT, CARD_HEIGHT - 200, '600 36px sans-serif', COLORS.accentAlt)
}

export function createWrappedCardBlob(stats: WrappedStats): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const context = canvas.getContext('2d')
  if (!context) return Promise.reject(new Error('Canvas is not available.'))

  drawCard(context, stats)
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Card image could not be created.'))),
      'image/png',
    )
  })
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

export async function shareWrappedCard(stats: WrappedStats): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const blob = await createWrappedCardBlob(stats)
  const fileName = `feroxabot-${WRAPPED_YEAR}-sarilmis-${stats.username}.png`
  const file = new File([blob], fileName, { type: 'image/png' })

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `Feroxabot ${WRAPPED_YEAR} Sarılmış` })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
    }
  }

  downloadBlob(blob, fileName)
  return 'downloaded'
}
