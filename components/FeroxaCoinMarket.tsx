'use client'

import React, { useState, useEffect } from 'react'
import { TrendingUp, TrendingDown, Coins, ArrowUpRight, ArrowDownRight, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FeroxaCoinProps {
  jeton: number
  onJetonGuncelle: (yeniJeton: number) => void
}

export function FeroxaCoinMarket({ jeton, onJetonGuncelle }: FeroxaCoinProps) {
  // Sitenin 300K-500K ekonomisine uygun başlangıç fiyatı: 50.000 Jeton
  const [fiyat, setFiyat] = useState<number>(50000)
  const [oncekiFiyat, setOncekiFiyat] = useState<number>(48500)
  const [gecmis, setGecmis] = useState<number[]>([42000, 44500, 43800, 47000, 48500, 50000])
  
  // Kullanıcının elindeki FeroxaCoin (FC) miktarı
  const [fcBakiye, setFcBakiye] = useState<number>(0)
  const [islemMiktari, setIslemMiktari] = useState<string>('1')
  const [mesaj, setMesaj] = useState<{ tip: 'basari' | 'hata'; metin: string } | null>(null)

  // Sayfa açıldığında kullanıcının mevcut FC bakiyesini yükle
  useEffect(() => {
    const kayitliFc = localStorage.getItem('feroxa_fc_bakiye')
    if (kayitliFc) setFcBakiye(Number(kayitliFc))
  }, [])

  // Her 5 saniyede bir canlı piyasa dalgalanması simülasyonu
  useEffect(() => {
    const interval = setInterval(() => {
      setFiyat((suAnki) => {
        setOncekiFiyat(suAnki)
        // -%8 ile +%8.5 arası rastgele değişim
        const degisimOrani = (Math.random() * 0.165) - 0.08
        // Taban fiyat: 15.000 Jeton (15K'nın altına asla düşmez)
        const yeni = Math.max(15000, Math.round(suAnki * (1 + degisimOrani)))
        setGecmis((prev) => [...prev.slice(-11), yeni])
        return yeni
      })
    }, 5000)

    return () => clearInterval(interval)
  }, [])

  const degisimYuzdesi = (((fiyat - oncekiFiyat) / oncekiFiyat) * 100).toFixed(2)
  const yukselisteMi = fiyat >= oncekiFiyat
  const adet = Math.max(0, Number(islemMiktari) || 0)
  const toplamTutar = Math.round(adet * fiyat)

  const fcSatinAl = () => {
    if (adet <= 0) {
      setMesaj({ tip: 'hata', metin: 'Geçerli bir FC miktarı girin.' })
      return
    }
    if (jeton < toplamTutar) {
      setMesaj({ tip: 'hata', metin: 'Yetersiz Jeton bakiyesi!' })
      return
    }

    const yeniJeton = jeton - toplamTutar
    const yeniFc = Number((fcBakiye + adet).toFixed(4))

    onJetonGuncelle(yeniJeton)
    setFcBakiye(yeniFc)
    localStorage.setItem('feroxa_fc_bakiye', yeniFc.toString())
    setMesaj({ tip: 'basari', metin: `${adet} FC başarıyla satın alındı! (-${toplamTutar.toLocaleString()} Jeton)` })
  }

  const fcSat = () => {
    if (adet <= 0) {
      setMesaj({ tip: 'hata', metin: 'Geçerli bir FC miktarı girin.' })
      return
    }
    if (fcBakiye < adet) {
      setMesaj({ tip: 'hata', metin: 'Cüzdanında bu kadar FC yok!' })
      return
    }

    const yeniJeton = jeton + toplamTutar
    const yeniFc = Number((fcBakiye - adet).toFixed(4))

    onJetonGuncelle(yeniJeton)
    setFcBakiye(yeniFc)
    localStorage.setItem('feroxa_fc_bakiye', yeniFc.toString())
    setMesaj({ tip: 'basari', metin: `${adet} FC satıldı! (+${toplamTutar.toLocaleString()} Jeton)` })
  }

  // Mini grafik çizimi için min/max hesaplama
  const minFiyat = Math.min(...gecmis)
  const maxFiyat = Math.max(...gecmis)
  const aralik = maxFiyat - minFiyat || 1

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 text-white space-y-5">
      {/* Üst Bilgi & Canlı Fiyat */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30 font-black text-amber-400">
            FC
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold">FeroxaCoin</h2>
              <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-zinc-400">
                FC / JETON
              </span>
            </div>
            <p className="text-xs text-muted-foreground">Sanal Kripto Borsası • 5 sn&apos;de bir güncellenir</p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-2xl font-extrabold tabular-nums">
            {fiyat.toLocaleString()} <span className="text-xs font-normal text-zinc-400">Jeton</span>
          </div>
          <div
            className={cn(
              'inline-flex items-center gap-1 text-xs font-semibold',
              yukselisteMi ? 'text-emerald-400' : 'text-red-400',
            )}
          >
            {yukselisteMi ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {yukselisteMi ? `+${degisimYuzdesi}%` : `${degisimYuzdesi}%`}
          </div>
        </div>
      </div>

      {/* Canlı Mini Mum/Çubuk Grafiği */}
      <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4">
        <div className="mb-2 flex items-center justify-between text-xs text-zinc-400">
          <span>Son Fiyat Hareketleri</span>
          <span>Zirve: {maxFiyat.toLocaleString()} Jeton</span>
        </div>
        <div className="flex h-24 items-end gap-1.5 pt-2">
          {gecmis.map((deger, index) => {
            const yukseklik = Math.max(15, Math.round(((deger - minFiyat) / aralik) * 100))
            const onceki = index > 0 ? gecmis[index - 1] : deger
            const artis = deger >= onceki
            return (
              <div
                key={index}
                title={`${deger.toLocaleString()} Jeton`}
                className={cn(
                  'flex-1 rounded-t transition-all duration-500',
                  artis ? 'bg-emerald-500/70 hover:bg-emerald-400' : 'bg-red-500/70 hover:bg-red-400',
                )}
                style={{ height: `${yukseklik}%` }}
              />
            )
          })}
        </div>
      </div>

      {/* Cüzdan Özeti */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Wallet className="h-3.5 w-3.5 text-amber-400" />
            <span>FC Bakiyen</span>
          </div>
          <div className="mt-1 text-base font-bold tabular-nums">{fcBakiye} FC</div>
          <div className="text-[11px] text-zinc-500">
            ≈ {Math.round(fcBakiye * fiyat).toLocaleString()} Jeton değerinde
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Coins className="h-3.5 w-3.5 text-violet-400" />
            <span>Kullanılabilir Jeton</span>
          </div>
          <div className="mt-1 text-base font-bold tabular-nums">{jeton.toLocaleString()}</div>
          <div className="text-[11px] text-zinc-500">
            Maks. {(jeton / fiyat).toFixed(2)} FC alınabilir
          </div>
        </div>
      </div>

      {/* Al / Sat İşlem Alanı */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>İşlem Miktarı (FC)</span>
          <span>Toplam: <strong className="text-white">{toplamTutar.toLocaleString()} Jeton</strong></span>
        </div>

        <div className="flex gap-2">
          <input
            type="number"
            step="0.1"
            min="0.1"
            value={islemMiktari}
            onChange={(e) => setIslemMiktari(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm font-medium focus:border-zinc-600 focus:outline-none"
            placeholder="Örn: 1.5"
          />
          <button
            type="button"
            onClick={() => setIslemMiktari((jeton / fiyat).toFixed(2))}
            className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
          >
            Max Al
          </button>
          <button
            type="button"
            onClick={() => setIslemMiktari(fcBakiye.toString())}
            className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
          >
            Tümünü Sat
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={fcSatinAl}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-500"
          >
            <ArrowUpRight className="h-4 w-4" />
            FC Satın Al
          </button>

          <button
            type="button"
            onClick={fcSat}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 py-3 text-sm font-bold text-white transition hover:bg-red-500"
          >
            <ArrowDownRight className="h-4 w-4" />
            FC Sat
          </button>
        </div>
      </div>

      {mesaj && (
        <div
          className={cn(
            'rounded-xl border px-4 py-2.5 text-xs font-medium',
            mesaj.tip === 'basari'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/40 bg-red-500/10 text-red-300',
          )}
        >
          {mesaj.metin}
        </div>
      )}
    </section>
  )
}
