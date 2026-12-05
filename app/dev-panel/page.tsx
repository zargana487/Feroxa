import type { Metadata } from 'next'
import { DevPanel } from '@/components/dev/dev-panel'

export const metadata: Metadata = {
  title: 'Badge Panel',
  robots: { index: false, follow: false },
}

export default function DevPanelRoute() {
  return <DevPanel />
}
