import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { InstallPrompt } from '@/components/pwa/install-prompt'
import { ServiceWorkerRegister } from '@/components/pwa/service-worker-register'
import { PROFILE_FONTS_STYLESHEET } from '@/lib/feroxy'
import './globals.css'

const geistSans = Geist({ subsets: ['latin', 'latin-ext'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin', 'latin-ext'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: {
    default: 'Feroxa Bot | Bağlantıların tek siyah sayfada',
    template: '%s | Feroxa Bot',
  },
  description:
    'Avatarın, arka plan müziğin ve sosyal medya bağlantılarınla şık bir biyografi sayfası oluştur. Tüm bağlantıların için tek bir adres.',
  applicationName: 'Feroxa Bot',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://feroxabot.com'),
  openGraph: { siteName: 'Feroxa Bot', locale: 'tr_TR', type: 'website' },
  appleWebApp: {
    capable: true,
    title: 'Feroxa Bot',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: '/icons/icon-192.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#000000',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="tr" className={`dark bg-background ${geistSans.variable} ${geistMono.variable}`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={PROFILE_FONTS_STYLESHEET} />
      </head>
      <body className="min-h-dvh font-sans antialiased">
        {children}
        <ServiceWorkerRegister />
        <InstallPrompt />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
