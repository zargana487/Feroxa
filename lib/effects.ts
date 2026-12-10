// Profil efektleri. Ücretsiz efektler herkese açıktır; premium efektler yalnızca aktif Feroxy üyelerinde görünür.
export const PROFILE_EFFECTS = [
  { id: 'radioactive', label: 'Radioactive', premium: false },
  { id: 'fire', label: 'Fire', premium: false },
  { id: 'cyber-blue', label: 'Cyber Blue', premium: false },
  { id: 'dark-void', label: 'Dark Mode Void', premium: true },
  { id: 'snow', label: 'Snow Flurries', premium: true },
  { id: 'sakura', label: 'Sakura Petals', premium: true },
  { id: 'golden-crown', label: 'Golden Crown', premium: true },
  { id: 'glitch', label: 'Glitch Matrix', premium: true },
  { id: 'blood-moon', label: 'Blood Moon', premium: true },
] as const

export type ProfileEffectId = (typeof PROFILE_EFFECTS)[number]['id']

export function isProfileEffectId(value: unknown): value is ProfileEffectId {
  return PROFILE_EFFECTS.some((effect) => effect.id === value)
}

// Efekt yalnızca ücretsizse veya sahibinin Feroxy üyeliği aktifse döner; aksi halde null.
export function visibleEffect(value: unknown, feroxyActive: boolean): ProfileEffectId | null {
  if (!isProfileEffectId(value)) return null
  const effect = PROFILE_EFFECTS.find((item) => item.id === value)
  return effect && (!effect.premium || feroxyActive) ? value : null
}
