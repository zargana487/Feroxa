export type AnimatedBackdropKind = 'rain' | 'aurora' | 'lava' | 'nebula'

// `css` is the static fallback (also used for the picker tile). `animated` replaces it with a live canvas backdrop.
export const BACKGROUND_PRESETS = [
  { id: 'midnight', label: 'Midnight', css: '#000000', animated: null },
  { id: 'graphite', label: 'Grafit', css: '#09090b', animated: null },
  { id: 'slate-fade', label: 'Ash fade', css: 'linear-gradient(160deg, #18181b 0%, #000000 70%)', animated: null },
  { id: 'indigo-night', label: 'Indigo night', css: 'linear-gradient(160deg, #1e1b4b 0%, #000000 75%)', animated: null },
  { id: 'emerald-night', label: 'Emerald night', css: 'linear-gradient(160deg, #052e16 0%, #000000 75%)', animated: null },
  { id: 'rose-night', label: 'Rose night', css: 'linear-gradient(160deg, #4c0519 0%, #000000 75%)', animated: null },
  { id: 'night-rain', label: 'Night Rain', css: 'linear-gradient(160deg, #0b1220 0%, #020308 80%)', animated: 'rain' },
  { id: 'aurora', label: 'Aurora Borealis', css: 'linear-gradient(160deg, #052e2b 0%, #000000 75%)', animated: 'aurora' },
  { id: 'lava-flow', label: 'Lava Flow', css: 'linear-gradient(160deg, #431407 0%, #000000 75%)', animated: 'lava' },
  { id: 'deep-space', label: 'Deep Space', css: 'linear-gradient(160deg, #1e1b4b 0%, #000000 80%)', animated: 'nebula' },
] as const

export type BackgroundPreset = (typeof BACKGROUND_PRESETS)[number]
export type BackgroundPresetId = BackgroundPreset['id']

export const DEFAULT_BACKGROUND_ID: BackgroundPresetId = 'midnight'

export function isBackgroundPresetId(id: string): id is BackgroundPresetId {
  return BACKGROUND_PRESETS.some((preset) => preset.id === id)
}

export function findBackgroundPreset(id: string): BackgroundPreset {
  return BACKGROUND_PRESETS.find((preset) => preset.id === id) ?? BACKGROUND_PRESETS[0]
}
