export const BACKGROUND_PRESETS = [
  { id: 'midnight', label: 'Gece yarısı', css: '#000000' },
  { id: 'graphite', label: 'Grafit', css: '#09090b' },
  { id: 'slate-fade', label: 'Kül geçişi', css: 'linear-gradient(160deg, #18181b 0%, #000000 70%)' },
  { id: 'indigo-night', label: 'İndigo gecesi', css: 'linear-gradient(160deg, #1e1b4b 0%, #000000 75%)' },
  { id: 'emerald-night', label: 'Zümrüt gecesi', css: 'linear-gradient(160deg, #052e16 0%, #000000 75%)' },
  { id: 'rose-night', label: 'Gül gecesi', css: 'linear-gradient(160deg, #4c0519 0%, #000000 75%)' },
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
