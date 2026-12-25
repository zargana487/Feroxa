'use client'

import React, { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { CinemaNav } from '@/components/cinema/cinema-nav'
import { SiteFooterCinema } from '@/components/cinema/site-footer-cinema'
import { Megaphone, CheckCircle2, AlertCircle, Send, Sparkles, MonitorPlay, Layout } from 'lucide-react'

export default function ReklamVerPage() {
  const [form, setForm] = useState({ name: '', email: '', company: '', message: '' })
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setStatus('idle')

    const supabase = createClient()
    const { error } = await supabase.from('ad_inquiries').insert([
      {
        name: form.name.trim(),
        email: form.email.trim(),
        company: form.company.trim() || null,
        message: form.message.trim(),
      },
    ])

    setBusy(false)
    if (error) {
      setStatus('error')
    } else {
      setStatus('success')
      setForm({ name: '', email: '', company: '', message: '' })
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-white">
      <CinemaNav />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6">
        <div className="mb-10 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold text-sky-300">
            <Megaphone className="size-3.5" /> Sponsorluk & Reklam
          </span>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Feroxa'da Reklam Verin</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">
            Binlerce sinema ve dizi izleyicisine doğrudan ulaşın. Video önü (Pre-Roll) veya sayfa içi banner alanlarımız için teklif alın.
          </p>
        </div>

        <div className="mb-10 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-sky-500/15 bg-slate-900/40 p-5">
            <MonitorPlay className="mb-3 size-6 text-sky-400" />
            <h3 className="font-semibold">Film Başı Video (Pre-Roll)</h3>
            <p className="mt-1 text-xs text-slate-400">Her izleme öncesinde tekil ve tam ekran odaklı kısa video gösterimi.</p>
          </div>
          <div className="rounded-2xl border border-sky-500/15 bg-slate-900/40 p-5">
            <Layout className="mb-3 size-6 text-sky-400" />
            <h3 className="font-semibold">Ana Sayfa & Yan Banner</h3>
            <p className="mt-1 text-xs text-slate-400">Tüm sayfalarda yüksek görünürlüklü görsel veya HTML banner alanları.</p>
          </div>
          <div className="rounded-2xl border border-sky-500/15 bg-slate-900/40 p-5">
            <Sparkles className="mb-3 size-6 text-sky-400" />
            <h3 className="font-semibold">Özel Sponsorluk</h3>
            <p className="mt-1 text-xs text-slate-400">Haftalık ve aylık sabit fiyatlı doğrudan marka iş birlikleri.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-4 rounded-3xl border border-sky-500/20 p-6 sm:p-8 glass">
          <h2 className="text-xl font-bold">Reklam Başvuru Formu</h2>

          {status === 'success' && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm text-emerald-300">
              <CheckCircle2 className="size-5 shrink-0" />
              Talebiniz başarıyla alındı! En kısa sürede e-posta adresinizden dönüş yapacağız.
            </div>
          )}

          {status === 'error' && (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-300">
              <AlertCircle className="size-5 shrink-0" />
              Gönderim sırasında bir hata oluştu. Lütfen tekrar deneyin.
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Adınız Soyadınız *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ad Soyad"
                className="h-11 w-full rounded-xl border border-sky-500/20 bg-slate-950/70 px-3.5 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">E-posta Adresiniz *</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="ornek@marka.com"
                className="h-11 w-full rounded-xl border border-sky-500/20 bg-slate-950/70 px-3.5 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">Marka / Site Adı (Opsiyonel)</label>
            <input
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              placeholder="Şirket veya web sitesi"
              className="h-11 w-full rounded-xl border border-sky-500/20 bg-slate-950/70 px-3.5 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">Reklam Talebiniz ve Bütçe Planınız *</label>
            <textarea
              required
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Hangi reklam alanını (Video önü, Banner vb.) kaç gün süreyle kiralamak istediğinizi yazın..."
              className="w-full rounded-xl border border-sky-500/20 bg-slate-950/70 p-3.5 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl btn-cinema text-sm font-semibold text-white disabled:opacity-60"
          >
            <Send className="size-4" />
            {busy ? 'Gönderiliyor...' : 'Teklif Talebi Gönder'}
          </button>
        </form>
      </main>

      <SiteFooterCinema />
    </div>
  )
}
