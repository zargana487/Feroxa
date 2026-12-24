export const CATEGORIES = [
  'Korku',
  'Aksiyon',
  'Bilim Kurgu',
  'Dram',
  'Komedi',
  'Gerilim',
  'Animasyon',
] as const

export type Category = (typeof CATEGORIES)[number]

export function categorySlug(category: string): string {
  return category
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export function isValidCategory(value: string): boolean {
  return (CATEGORIES as readonly string[]).includes(value)
}
