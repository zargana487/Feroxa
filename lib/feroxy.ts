export const DAY_MS = 24 * 60 * 60 * 1000

export type FeroxyTier = 'bronze' | 'silver' | 'gold' | 'emerald' | 'opal'
export type FeroxyPlanId = 'monthly' | 'yearly'

export const FEROXY_PLANS = {
  monthly: {
    id: 'monthly',
    label: 'Aylık Feroxy',
    priceEur: 5.99,
    priceLabel: '5.99 € / ay',
    days: 30,
    bonus: 150_000,
    features: [
      '+150.000 Anında Jeton',
      '10+ Özel Yazı Tipi (Font)',
      'Neon İsim Parlaması (Glow)',
      'Hareketli GIF / Video Arka Plan & Avatar',
      'Özel İmleç Parıltısı (Cursor Trail)',
      'Parlayan Profil Çerçevesi',
      'Aylık Evrimleşen Feroxy Rozeti',
    ],
  },
  yearly: {
    id: 'yearly',
    label: 'Yıllık Feroxy',
    priceEur: 9.99,
    priceLabel: '9.99 € / yıl',
    days: 365,
    bonus: 300_000,
    features: [
      '+300.000 Anında Jeton',
      'Tüm Aylık Feroxy Özellikleri',
      '12 Ay Boyunca Kademe Atlayan Opal Rozet Yolu',
      '%86 Yıllık Tasarruf',
    ],
  },
} as const

export function isFeroxyPlanId(value: unknown): value is FeroxyPlanId {
  return value === 'monthly' || value === 'yearly'
}

// Jeton ile alınan Feroxy günleri.
export const JETON_FEROXY_PLANS = [
  { id: 'jeton3', cost: 500_000, days: 3, label: '3 Gün Feroxy' },
  { id: 'jeton7', cost: 1_000_000, days: 7, label: '7 Gün Feroxy' },
] as const

export type JetonFeroxyPlanId = (typeof JETON_FEROXY_PLANS)[number]['id']

export const FEROXY_TIERS: readonly { id: FeroxyTier; label: string; startDay: number; range: string }[] = [
  { id: 'bronze', label: 'Feroxy Bronz', startDay: 1, range: '1. ay (1–30. gün)' },
  { id: 'silver', label: 'Feroxy Gümüş', startDay: 31, range: '2. ay (31–60. gün)' },
  { id: 'gold', label: 'Feroxy Altın', startDay: 61, range: '3–5. ay (61–150. gün)' },
  { id: 'emerald', label: 'Feroxy Zümrüt', startDay: 151, range: '6–11. ay (151–330. gün)' },
  { id: 'opal', label: 'Feroxy Opal', startDay: 331, range: '12. ay ve sonrası (331+ gün)' },
]

export const FEROXY_TIER_IDS: readonly FeroxyTier[] = FEROXY_TIERS.map((tier) => tier.id)

export function isFeroxyTier(value: unknown): value is FeroxyTier {
  return typeof value === 'string' && (FEROXY_TIER_IDS as readonly string[]).includes(value)
}

export function tierLabel(tier: FeroxyTier): string {
  return FEROXY_TIERS.find((item) => item.id === tier)?.label ?? 'Feroxy'
}

export type FeroxyStatus = {
  // Üyelik süresi devam ediyor mu? (Özellikler yalnızca aktifken çalışır.)
  active: boolean
  // Gösterilecek rozet kademesi (aktif değilse ve elle verilmediyse null).
  tier: FeroxyTier | null
  // Kademe geliştirici panelinden elle mi ayarlandı?
  manualTier: boolean
  startDate: string | null
  until: string | null
  daysLeft: number
  // Başlangıçtan bu yana kaçıncı gündeyiz (1'den başlar).
  dayNumber: number
  monthNumber: number
  nextTier: FeroxyTier | null
  daysToNext: number | null
  // Mevcut kademe içindeki ilerleme, 0–1.
  progress: number
}

export const NO_FEROXY: FeroxyStatus = {
  active: false,
  tier: null,
  manualTier: false,
  startDate: null,
  until: null,
  daysLeft: 0,
  dayNumber: 0,
  monthNumber: 0,
  nextTier: null,
  daysToNext: null,
  progress: 0,
}

export function tierForDay(dayNumber: number): FeroxyTier {
  let current: FeroxyTier = 'bronze'
  for (const tier of FEROXY_TIERS) {
    if (dayNumber >= tier.startDay) current = tier.id
  }
  return current
}

type FeroxyInput = {
  feroxyStartDate?: string | null
  feroxyUntil?: string | null
  manualTier?: FeroxyTier | null
}

// Abonelik başlangıç tarihinden geçen aya göre rozet kademesini hesaplar. Aylık ve yıllık planlar aynı yolu izler.
export function computeFeroxyStatus(input: FeroxyInput, now = Date.now()): FeroxyStatus {
  const manual = input.manualTier && isFeroxyTier(input.manualTier) ? input.manualTier : null
  const untilMs = input.feroxyUntil ? Date.parse(input.feroxyUntil) : Number.NaN
  const startMs = input.feroxyStartDate ? Date.parse(input.feroxyStartDate) : Number.NaN
  const active = Number.isFinite(untilMs) && untilMs > now

  if (!active && !manual) return { ...NO_FEROXY, startDate: input.feroxyStartDate ?? null, until: input.feroxyUntil ?? null }

  const dayNumber = Number.isFinite(startMs) ? Math.max(1, Math.floor((now - startMs) / DAY_MS) + 1) : 1
  const computedTier = tierForDay(dayNumber)
  const tier = manual ?? computedTier
  const currentIndex = FEROXY_TIERS.findIndex((item) => item.id === computedTier)
  const next = active ? FEROXY_TIERS[currentIndex + 1] : undefined
  const current = FEROXY_TIERS[currentIndex]

  return {
    active,
    tier,
    manualTier: manual !== null,
    startDate: input.feroxyStartDate ?? null,
    until: input.feroxyUntil ?? null,
    daysLeft: active ? Math.max(0, Math.ceil((untilMs - now) / DAY_MS)) : 0,
    dayNumber: active ? dayNumber : 0,
    monthNumber: active ? Math.ceil(dayNumber / 30) : 0,
    // Süre, bir sonraki kademeden önce bitiyorsa evrim gerçekleşmez.
    nextTier: next && untilMs > (startMs ?? 0) + (next.startDay - 1) * DAY_MS ? next.id : null,
    daysToNext: next && untilMs > (startMs ?? 0) + (next.startDay - 1) * DAY_MS ? next.startDay - dayNumber : null,
    progress: next ? Math.min(1, Math.max(0, (dayNumber - current.startDay) / (next.startDay - current.startDay))) : 1,
  }
}

// Profil görünümü özellikleri (yalnızca aktif Feroxy ile görünür).
export type ProfileStyle = {
  font: string | null
  glow: boolean
  glowColor: string
  frame: boolean
  frameColor: string
  cursorTrail: boolean
  cursorColor: string
}

export const DEFAULT_PROFILE_STYLE: ProfileStyle = {
  font: null,
  glow: false,
  glowColor: '#a855f7',
  frame: false,
  frameColor: '#f59e0b',
  cursorTrail: false,
  cursorColor: '#38bdf8',
}

export const PROFILE_FONTS = [
  { id: 'orbitron', label: 'Orbitron', family: 'Orbitron' },
  { id: 'pacifico', label: 'Pacifico', family: 'Pacifico' },
  { id: 'press-start', label: 'Press Start 2P', family: "'Press Start 2P'" },
  { id: 'bebas', label: 'Bebas Neue', family: "'Bebas Neue'" },
  { id: 'righteous', label: 'Righteous', family: 'Righteous' },
  { id: 'audiowide', label: 'Audiowide', family: 'Audiowide' },
  { id: 'caveat', label: 'Caveat', family: 'Caveat' },
  { id: 'cinzel', label: 'Cinzel', family: 'Cinzel' },
  { id: 'bungee', label: 'Bungee', family: 'Bungee' },
  { id: 'marker', label: 'Permanent Marker', family: "'Permanent Marker'" },
  { id: 'special-elite', label: 'Special Elite', family: "'Special Elite'" },
  { id: 'monoton', label: 'Monoton', family: 'Monoton' },
] as const

// Tüm yazı tiplerini tek istekte yükleyen Google Fonts bağlantısı (yazı tipi dosyaları yalnızca kullanılınca iner).
export const PROFILE_FONTS_STYLESHEET =
  'https://fonts.googleapis.com/css2?' +
  [
    'Orbitron:wght@600',
    'Pacifico',
    'Press+Start+2P',
    'Bebas+Neue',
    'Righteous',
    'Audiowide',
    'Caveat:wght@600',
    'Cinzel:wght@600',
    'Bungee',
    'Permanent+Marker',
    'Special+Elite',
    'Monoton',
  ]
    .map((family) => `family=${family}`)
    .join('&') +
  '&display=swap'

export type ProfileFontId = (typeof PROFILE_FONTS)[number]['id']

export function isProfileFontId(value: unknown): value is ProfileFontId {
  return PROFILE_FONTS.some((font) => font.id === value)
}

export function fontFamilyFor(id: string | null): string | undefined {
  const font = PROFILE_FONTS.find((item) => item.id === id)
  return font ? `${font.family}, var(--font-geist-sans), sans-serif` : undefined
}

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/
export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR.test(value)
}
