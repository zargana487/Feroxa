import type { Metadata } from 'next'
import { DashboardGate } from '@/components/dashboard/dashboard-gate'

export const metadata: Metadata = {
  title: 'Panel',
}

export default function DashboardPage() {
  return <DashboardGate />
}
