import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Feroxa Bot',
    short_name: 'Feroxa Bot',
    description: 'Create your personal link-in-bio page, earn Coins, and claim a username in the Handle Market.',
    lang: 'tr',
    dir: 'ltr',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#000000',
    theme_color: '#000000',
    categories: ['social', 'lifestyle'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Panel', url: '/dashboard' },
      { name: 'Handle Market', url: '/market' },
      { name: 'Quests', url: '/gorevler' },
    ],
  }
}
