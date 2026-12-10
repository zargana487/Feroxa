'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const WHEEL_SLICES = [
  { label: '3 Gün Feroxy', prize: 'feroxy', color: '#d97706' },
  { label: '100K Jeton', prize: 'coins', color: '#7c3aed' },
  { label: 'Boş', prize: 'empty', color: '#18181b' },
  { label: '100K Jeton', prize: 'coins', color: '#2563eb' },
  { label: 'Boş', prize: 'empty', color: '#27272a' },
] as const

type WheelPrize = 'feroxy' | 'coins' | 'empty'

export function SpinWheel({ onWinCoins }: { onWinCoins: (amount: number) => void }) {
  const [rotation, setRotation] = useState(0)
  const [busy, setBusy] = useState(false)
  const [prize, setPrize] = useState<WheelPrize | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [kalanSure, setKalanSure] = useState<string | null>(null)

  const sliceAngle = 360 / WHEEL_SLICES.length
  const gradientStops = WHEEL_SLICES.map(
    (slice, i) => `${slice.color} ${i * sliceAngle}deg ${(i + 1) * sliceAngle}deg`,
  ).join(', ')

  useEffect(() => {
    const kontrolEt = () => {
      const sonCevirme = localStorage.getItem('feroxa_last_wheel_spin')
      if (!sonCevirme) return setKalanSure(null)
      const gecenSure = Date.now() - Number(sonCevirme)
      const yirmiDortSaat = 24 * 60 * 60 * 1000
      if (gecenSure < yirmiDortSaat) {
        const kalan = yirmiDortSaat - gecenSure
        const saat = Math.floor(kalan / (1000 * 60 * 60))
        const dakika = Math.floor((kalan % (1000 * 60 * 60)) / (1000 * 60))
        setKalanSure(`${saat} saat ${dakika} dakika`)
      } else {
        setKalanSure(null)
      }
    }
    kontrolEt()
    const timer = setInterval(kontrolEt, 60000)
    return () => clearInterval(timer)
  }, [])

  async function spin() {
    if (busy || kalanSure) {
      if (kalanSure) setError(`Çarkı tekrar çevirmek için ${kalanSure} beklemelisin.`)
      return
    }
    setBusy(true)
    setError(null)
    setPrize(null)

    const sans = Math.random() * 100
    const secilenOdul: WheelPrize = sans < 0.1 ? 'feroxy' : sans < 50 ? 'coins' : 'empty'
    const matching = WHEEL_SLICES.map((s, i) => (s.prize === secilenOdul ? i : -1)).filter((i) => i !== -1)
    const targetIndex = matching[Math.floor(Math.random() * matching.length)]

    const sliceCenter = targetIndex * sliceAngle + sliceAngle / 2
    const targetRotation = (360 - sliceCenter) % 360
    const current = ((rotation % 360) + 360) % 360
    setRotation(rotation + 1800 + ((targetRotation - current + 360) % 360))

    await new Promise((r) => window.setTimeout(r, 3500))
    if (secilenOdul === 'coins') onWinCoins(100000)

    localStorage.setItem('feroxa_last_wheel_spin', Date.now().toString())
    setKalanSure('23 saat 59 dakika')
    setPrize(secilenOdul)
    setBusy(false)
  }

  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-8">
      <div>
        <h2 className="text-lg font-semibold">Feroxa Günlük Çark</h2>
        <p className="text-sm text-muted-foreground">24 saatte 1 kez ücretsiz çevir! 100.000 Jeton veya %0.1 şansla 3 Günlük Feroxy kazan.</p>
      </div>
      <div className="relative mx-auto my-2 flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
        <div className="absolute -top-3 z-20 h-0 w-0 border-x-[12px] border-t-[20px] border-x-transparent border-t-amber-400" />
        <div
          className="relative h-full w-full overflow-hidden rounded-full border-4 border-zinc-700 shadow-2xl"
          style={{
            background: `conic-gradient(${gradientStops})`,
            transform: `rotate(${rotation}deg)`,
            transition: 'transform 3.5s cubic-bezier(0.15, 0.85, 0.2, 1)',
          }}
        >
          {WHEEL_SLICES.map((slice, index) => (
            <div
              key={index}
              className="absolute inset-0 flex justify-center pt-6 text-xs font-extrabold text-white"
              style={{ transform: `rotate(${index * sliceAngle + sliceAngle / 2}deg)` }}
            >
              <span className="max-w-[70px] text-center leading-tight">{slice.label}</span>
            </div>
          ))}
        </div>
        <div className="absolute z-10 flex h-12 w-12 items-center justify-center rounded-full border-2 border-zinc-600 bg-zinc-950 text-xs font-black text-amber-400">
          FB
        </div>
      </div>
      <button
        type="button"
        onClick={() => void spin()}
        disabled={busy || Boolean(kalanSure)}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-amber-500 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {busy ? 'Çark Dönüyor…' : kalanSure ? `Bekleme: ${kalanSure}` : 'Ücretsiz Çevir (24 Saatte 1)'}
      </button>
      {error && <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
      {prize && !error && (
        <p className={cn('rounded-xl border px-4 py-3 text-sm font-medium', prize !== 'empty' ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-border bg-secondary text-muted-foreground')}>
          {prize === 'feroxy' ? 'İNANILMAZ! 3 Günlük Feroxy kazandın!' : prize === 'coins' ? 'Tebrikler! +100.000 Jeton kazandın!' : 'Boş geldi! Yarın tekrar dene.'}
        </p>
      )}
    </section>
  )
}
