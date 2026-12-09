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

export function SpinWheel({ onDone }: { onDone?: () => void }) {
  const [rotation, setRotation] = useState(0)
  const [busy, setBusy] = useState(false)
  const [prize, setPrize] = useState<WheelPrize | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [kalanSure, setKalanSure] = useState<string | null>(null)

  const sliceAngle = 360 / WHEEL_SLICES.length
  const gradientStops = WHEEL_SLICES.map(
    (slice, i) => `${slice.color} ${i * sliceAngle}deg ${(i + 1) * sliceAngle}deg`,
  ).join(', ')

  // 24 saat kontrolü
  useEffect(() => {
    const kontrolEt = () => {
      const sonCevirme = localStorage.getItem('feroxa_last_wheel_spin')
      if (!sonCevirme) {
        setKalanSure(null)
        return
      }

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
    if (busy) return
    if (kalanSure) {
      setError(`Çarkı tekrar çevirmek için ${kalanSure} beklemelisin.`)
      return
    }

    setBusy(true)
    setError(null)
    setPrize(null)

    // %0.1 Feroxy, %49.9 100K Jeton, %50 Boş
    const sans = Math.random() * 100
    let secilenOdul: WheelPrize = 'empty'

    if (sans < 0.1) {
      secilenOdul = 'feroxy'
    } else if (sans < 50) {
      secilenOdul = 'coins'
    }

    const matchingIndexes = WHEEL_SLICES.map((s, idx) => (s.prize === secilenOdul ? idx : -1)).filter((i) => i !== -1)
    const targetIndex = matchingIndexes[Math.floor(Math.random() * matchingIndexes.length)]

    const sliceCenter = targetIndex * sliceAngle + sliceAngle / 2
    const targetRotation = (360 - sliceCenter) % 360
    const current = ((rotation % 360) + 360) % 360
    const delta = 1800 + ((targetRotation - current + 360) % 360)

    setRotation(rotation + delta)

    // Çark animasyonu bitene kadar (3.5 sn) bekle
    await new Promise((resolve) => window.setTimeout(resolve, 3500))

    // Ödülü mevcut sistemine işlemek istersen buraya kendi bakiye/premium API isteğini ekleyebilirsin:
    try {
      if (secilenOdul === 'coins') {
        // Örnek: await fetch('/api/add-coins', { method: 'POST', body: JSON.stringify({ amount: 100000 }) })
      } else if (secilenOdul === 'feroxy') {
        // Örnek: await fetch('/api/add-premium', { method: 'POST', body: JSON.stringify({ days: 3 }) })
      }
    } catch {
      // API bağlantısı yoksa bile çark arayüzünü bozmaz
    }

    localStorage.setItem('feroxa_last_wheel_spin', Date.now().toString())
    setKalanSure('23 saat 59 dakika')
    setPrize(secilenOdul)
    setBusy(false)
    if (onDone) onDone()
  }

  let resultText = 'Boş geldi! Yarın tekrar şansını dene.'
  if (prize === 'feroxy') {
    resultText = 'İNANILMAZ! %0.1 şansla 3 Günlük Feroxy (Premium) kazandın ve hesabına tanımlandı!'
  } else if (prize === 'coins') {
    resultText = 'Tebrikler! Çarktan +100.000 Jeton kazandın!'
  }

  return (
    <section aria-labelledby="wheel-title" className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-8">
      <div>
        <h2 id="wheel-title" className="text-lg font-semibold">
          Feroxa Günlük Çark
        </h2>
        <p className="text-sm text-muted-foreground">
          24 saatte 1 kez ücretsiz çevir! 100.000 Jeton veya %0.1 şansla 3 Günlük Feroxy kazan.
        </p>
      </div>

      <div className="relative mx-auto my-2 flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
        <div
          aria-hidden="true"
          className="absolute -top-3 z-20 h-0 w-0 border-x-[12px] border-t-[20px] border-x-transparent border-t-amber-400 drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]"
        />

        <div
          className="relative h-full w-full overflow-hidden rounded-full border-4 border-zinc-700 shadow-[0_0_30px_rgba(0,0,0,0.9)]"
          style={{
            background: `conic-gradient(${gradientStops})`,
            transform: `rotate(${rotation}deg)`,
            transition: 'transform 3.5s cubic-bezier(0.15, 0.85, 0.2, 1)',
          }}
        >
          {WHEEL_SLICES.map((slice, index) => {
            const angle = index * sliceAngle + sliceAngle / 2
            return (
              <div
                key={index}
                className="absolute inset-0 flex justify-center pt-6 text-[11px] font-extrabold tracking-tight text-white sm:pt-7 sm:text-xs"
                style={{ transform: `rotate(${angle}deg)` }}
              >
                <span className="max-w-[70px] text-center leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  {slice.label}
                </span>
              </div>
            )
          })}
        </div>

        <div className="absolute z-10 flex h-12 w-12 items-center justify-center rounded-full border-2 border-zinc-600 bg-zinc-950 text-xs font-black text-amber-400 shadow-lg">
          FB
        </div>
      </div>

      <button
        type="button"
        onClick={() => void spin()}
        disabled={busy || Boolean(kalanSure)}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-amber-500 px-5 py-3 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {busy ? 'Çark Dönüyor…' : kalanSure ? `Tekrar Çevirmek İçin: ${kalanSure}` : 'Ücretsiz Çevir (24 Saatte 1)'}
      </button>

      {error && (
        <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}
      {prize && !error && (
        <p
          role="status"
          className={cn(
            'rounded-xl border px-4 py-3 text-sm font-medium tabular-nums',
            prize !== 'empty'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-border bg-secondary text-muted-foreground',
          )}
        >
          {resultText}
        </p>
      )}
    </section>
  )
}
