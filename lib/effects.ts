// Profil efektleri. Ücretsiz efektler herkese açıktır; premium efektler yalnızca aktif Feroxy üyelerinde görünür.
export const PROFILE_EFFECTS = [
  { id: 'radioactive', label: 'Radioactive', premium: false },
  { id: 'fire', label: 'Fire', premium: false },
  { id: 'cyber-blue', label: 'Cyber Blue', premium: false },
  { id: 'lightning', label: 'Storm Lightning', premium: false },
  { id: 'dark-void', label: 'Dark Mode Void', premium: true },
  { id: 'snow', label: 'Snow Flurries', premium: true },
  { id: 'sakura', label: 'Sakura Petals', premium: true },
  { id: 'golden-crown', label: 'Golden Crown', premium: true },
  { id: 'glitch', label: 'Glitch Matrix', premium: true },
  { id: 'blood-moon', label: 'Blood Moon', premium: true },
  { id: 'money-rain', label: 'Money Rain', premium: true },
  { id: 'meteor-shower', label: 'Meteor Shower', premium: true },
  { id: 'smoke', label: 'Smoke Haze', premium: true },
] as const

// Creator-built effect. It is free for every account and is not listed in the Effects tab.
export const CUSTOM_EFFECT_ID = 'custom' as const

export type ProfileEffectId = (typeof PROFILE_EFFECTS)[number]['id'] | typeof CUSTOM_EFFECT_ID

export const CUSTOM_EFFECT_SHAPES = [
  { id: 'sparks', label: 'Sparks' },
  { id: 'snow', label: 'Snow' },
  { id: 'stars', label: 'Stars' },
  { id: 'hearts', label: 'Hearts' },
  { id: 'matrix', label: 'Matrix Code' },
  { id: 'petals', label: 'Petals' },
] as const

export type CustomEffectShape = (typeof CUSTOM_EFFECT_SHAPES)[number]['id']

export type CustomEffect = {
  color: string
  shape: CustomEffectShape
  speed: number
  density: number
}

export const CUSTOM_SPEED_RANGE = { min: 0.2, max: 3, step: 0.1 } as const
export const CUSTOM_DENSITY_RANGE = { min: 10, max: 200, step: 5 } as const

export const DEFAULT_CUSTOM_EFFECT: CustomEffect = {
  color: '#22d3ee',
  shape: 'sparks',
  speed: 1,
  density: 60,
}

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

export function isCustomEffectShape(value: unknown): value is CustomEffectShape {
  return CUSTOM_EFFECT_SHAPES.some((shape) => shape.id === value)
}

// Validates untrusted input from the request body. Returns null when the settings are missing or out of range.
export function parseCustomEffect(value: unknown): CustomEffect | null {
  if (typeof value !== 'object' || value === null) return null
  const { color, shape, speed, density } = value as Record<string, unknown>

  if (typeof color !== 'string' || !HEX_COLOR.test(color)) return null
  if (!isCustomEffectShape(shape)) return null
  if (typeof speed !== 'number' || !Number.isFinite(speed)) return null
  if (speed < CUSTOM_SPEED_RANGE.min || speed > CUSTOM_SPEED_RANGE.max) return null
  if (typeof density !== 'number' || !Number.isInteger(density)) return null
  if (density < CUSTOM_DENSITY_RANGE.min || density > CUSTOM_DENSITY_RANGE.max) return null

  return { color, shape, speed, density }
}

export function isProfileEffectId(value: unknown): value is ProfileEffectId {
  return value === CUSTOM_EFFECT_ID || PROFILE_EFFECTS.some((effect) => effect.id === value)
}

// Efekt yalnızca ücretsizse veya sahibinin Feroxy üyeliği aktifse döner; aksi halde null.
export function visibleEffect(value: unknown, feroxyActive: boolean): ProfileEffectId | null {
  if (!isProfileEffectId(value)) return null
  if (value === CUSTOM_EFFECT_ID) return value

  const effect = PROFILE_EFFECTS.find((item) => item.id === value)
  return effect && (!effect.premium || feroxyActive) ? value : null
}
