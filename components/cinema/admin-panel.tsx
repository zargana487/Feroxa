'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { CATEGORIES } from '@/lib/cinema/categories'
import type { Ad, Title } from '@/lib/cinema/types'
import { Loader2, Plus, Search, Trash2 } from 'lucide-react'

interface TmdbResult {
  id: number
  title: string
  release_date?: string
  poster_path?: string | null
}

interface TitleDraft {
  slug: string
  kind: 'movie' | 'series'
  status: 'published' | 'upcoming'
  title: string
  original_title: string
  overview: string
  poster_url: string
  backdrop_url: string
  year: string
  country: string
  runtime: string
  imdb_rating: string
  trailer_url: string
  categories: string[]
  cast_members: { name: string; photo_url: string; role: string }[]
  dub_video_url: string
  dub_embed_url: string
  orig_video_url: string
  orig_embed_url: string
  featured: boolean
}

const EMPTY_DRAFT: TitleDraft = {
  slug: '',
  kind: 'movie',
  status: 'published',
  title: '',
  original_title: '',
  overview: '',
  poster_url: '',
  backdrop_url: '',
  year: '',
  country: '',
  runtime: '',
  imdb_rating: '',
  trailer_url: '',
  categories: [],
  cast_members: [],
  dub_video_url: '',
  dub_embed_url: '',
  orig_video_url: '',
  orig_embed_url: '',
  featured: false,
}

async function authHeaders(): Promise<Record<string, string>> {
  const supabase = createClient()
  const { data } = await supabase.auth.getSession()
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token ?? ''}` }
}

function slugify(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i').replace(/ç/g, 'c').replace(/ğ/g, 'g')
    .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export function AdminPanel() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [tab, setTab] = useState<'titles' | 'ads'>('titles')

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        setIsAdmin(false)
        return
      }
      const { data: profile } = await supabase.from('profiles').select('is_admin').eq('id', data.user.id).maybeSingle()
      setIsAdmin(profile?.is_admin ?? false)
    })
  }, [])

  if (isAdmin === null) {
    return <p className="text-sm text-zinc-400">Yükleniyor...</p>
  }
  if (!isAdmin) {
    return (
      <p className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-300">
        Bu sayfaya sadece yönetici hesapları erişebilir.
      </p>
    )
  }

  return (
    <div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('titles')}
          className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
            tab === 'titles' ? 'btn-cinema text-white' : 'border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
          }`}
        >
          Film / Dizi Yönetimi
        </button>
        <button
          type="button"
          onClick={() => setTab('ads')}
          className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
            tab === 'ads' ? 'btn-cinema text-white' : 'border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
          }`}
        >
          Reklam Yönetimi
        </button>
      </div>
      <div className="mt-6">{tab === 'titles' ? <TitlesTab /> : <AdsTab />}</div>
    </div>
  )
}

/* ---------------- TİTLES ---------------- */

function TitlesTab() {
  const [draft, setDraft] = useState<TitleDraft>(EMPTY_DRAFT)
  const [tmdbQuery, setTmdbQuery] = useState('')
  const [tmdbResults, setTmdbResults] = useState<TmdbResult[]>([])
  const [searching, setSearching] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [existing, setExisting] = useState<Title[]>([])

  const loadExisting = useCallback(async () => {
    const res = await fetch('/api/cinema/admin/titles', {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ action: 'list' }),
    })
    const json = await res.json()
    if (Array.isArray(json.titles)) setExisting(json.titles)
  }, [])

  useEffect(() => {
    loadExisting()
  }, [loadExisting])

  async function searchTmdb() {
    setSearching(true)
    setError(null)
    const res = await fetch('/api/cinema/admin/titles', {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ action: 'search', query: tmdbQuery }),
    })
    const json = await res.json()
    setSearching(false)
    if (json.error) {
      setError(json.error)
      return
    }
    setTmdbResults(json.results ?? [])
  }

  async function fillFromTmdb(id: number) {
    setError(null)
    const res = await fetch('/api/cinema/admin/titles', {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ action: 'details', tmdbId: id }),
    })
    const json = await res.json()
    if (json.error) {
      setError(json.error)
      return
    }
    setDraft((d) => ({
      ...d,
      title: json.title ?? '',
      original_title: json.original_title ?? '',
      overview: json.overview ?? '',
      poster_url: json.poster_url ?? '',
      backdrop_url: json.backdrop_url ?? '',
      year: json.year ? String(json.year) : '',
      country: json.country ?? '',
      runtime: json.runtime ? String(json.runtime) : '',
      imdb_rating: json.imdb_rating ? String(json.imdb_rating) : '',
      categories: json.categories ?? [],
      cast_members: (json.cast_members ?? []).map((c: { name: string; photo_url?: string; role?: string }) => ({
        name: c.name,
        photo_url: c.photo_url ?? '',
        role: c.role ?? '',
      })),
      slug: slugify(json.title ?? ''),
    }))
  }

  async function save() {
    setSaving(true)
    setError(null)
    setMessage(null)
    const payload = {
      ...draft,
      slug: draft.slug || slugify(draft.title),
      year: draft.year ? Number(draft.year) : null,
      runtime: draft.runtime ? Number(draft.runtime) : null,
      imdb_rating: draft.imdb_rating ? Number(draft.imdb_rating) : null,
      cast_members: draft.cast_members.filter((c) => c.name.trim()),
    }
    const res = await fetch('/api/cinema/admin/titles', {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ action: 'save', title: payload }),
    })
    const json = await res.json()
    setSaving(false)
    if (json.error) {
      setError(json.error)
      return
    }
    setMessage('Kaydedildi!')
    setDraft(EMPTY_DRAFT)
    setTmdbResults([])
    loadExisting()
  }

  async function remove(id: string) {
    await fetch('/api/cinema/admin/titles', {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ action: 'delete', payload: { id } }),
    })
    loadExisting()
  }

  function set<K extends keyof TitleDraft>(key: K, value: TitleDraft[K]) {
    setDraft((d) => ({ ...d, [key]: value }))
  }

  const input = 'h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff4d1c]/60 focus:outline-none'

  return (
    <div className="space-y-8">
      {/* TMDB Arama */}
      <section className="rounded-2xl border border-white/10 p-5 glass">
        <h2 className="text-sm font-bold text-white">TMDB ile Hızlı Doldurma</h2>
        <div className="mt-3 flex gap-2">
          <input
            value={tmdbQuery}
            onChange={(e) => setTmdbQuery(e.target.value)}
            placeholder="Film adı ara..."
            className={input}
          />
          <button
            type="button"
            onClick={searchTmdb}
            disabled={searching || !tmdbQuery.trim()}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl btn-cinema px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {searching ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Search className="size-4" aria-hidden="true" />}
            Ara
          </button>
        </div>
        {tmdbResults.length > 0 && (
          <div className="mt-3 grid max-h-60 gap-2 overflow-y-auto">
            {tmdbResults.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => fillFromTmdb(r.id)}
                className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/5 p-2 text-left transition hover:bg-white/10"
              >
                {r.poster_path ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`https://image.tmdb.org/t/p/w92${r.poster_path}`} alt="" className="h-14 w-10 rounded object-cover" />
                ) : (
                  <span className="h-14 w-10 rounded bg-white/5" />
                )}
                <span>
                  <span className="block text-sm font-medium text-white">{r.title}</span>
                  <span className="block text-xs text-zinc-500">{r.release_date?.slice(0, 4)}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Form */}
      <section className="rounded-2xl border border-white/10 p-5 glass">
        <h2 className="text-sm font-bold text-white">{draft.title ? `"${draft.title}" düzenleniyor` : 'Yeni İçerik'}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="text-xs text-zinc-300">
            Film / Dizi Adı
            <input value={draft.title} onChange={(e) => set('title', e.target.value)} className={`mt-1 ${input}`} />
          </label>
          <label className="text-xs text-zinc-300">
            Slug (URL)
            <input value={draft.slug} onChange={(e) => set('slug', slugify(e.target.value))} className={`mt-1 ${input}`} placeholder="otomatik" />
          </label>
          <label className="text-xs text-zinc-300">
            Tür
            <select value={draft.kind} onChange={(e) => set('kind', e.target.value as TitleDraft['kind'])} className={`mt-1 ${input}`}>
              <option value="movie">Film</option>
              <option value="series">Dizi</option>
            </select>
          </label>
          <label className="text-xs text-zinc-300">
            Durum
            <select value={draft.status} onChange={(e) => set('status', e.target.value as TitleDraft['status'])} className={`mt-1 ${input}`}>
              <option value="published">Yayında</option>
              <option value="upcoming">Yakında</option>
            </select>
          </label>
          <label className="text-xs text-zinc-300">
            Yıl
            <input value={draft.year} onChange={(e) => set('year', e.target.value)} className={`mt-1 ${input}`} inputMode="numeric" />
          </label>
          <label className="text-xs text-zinc-300">
            Ülke
            <input value={draft.country} onChange={(e) => set('country', e.target.value)} className={`mt-1 ${input}`} />
          </label>
          <label className="text-xs text-zinc-300">
            Süre (dk)
            <input value={draft.runtime} onChange={(e) => set('runtime', e.target.value)} className={`mt-1 ${input}`} inputMode="numeric" />
          </label>
          <label className="text-xs text-zinc-300">
            IMDb Puanı
            <input value={draft.imdb_rating} onChange={(e) => set('imdb_rating', e.target.value)} className={`mt-1 ${input}`} inputMode="decimal" />
          </label>
          <label className="text-xs text-zinc-300">
            Afiş URL
            <input value={draft.poster_url} onChange={(e) => set('poster_url', e.target.value)} className={`mt-1 ${input}`} />
          </label>
          <label className="text-xs text-zinc-300">
            Kapak (Backdrop) URL
            <input value={draft.backdrop_url} onChange={(e) => set('backdrop_url', e.target.value)} className={`mt-1 ${input}`} />
          </label>
          <label className="text-xs text-zinc-300 md:col-span-2">
            Fragman URL
            <input value={draft.trailer_url} onChange={(e) => set('trailer_url', e.target.value)} className={`mt-1 ${input}`} />
          </label>
          <label className="text-xs text-zinc-300 md:col-span-2">
            Konu Özeti
            <textarea value={draft.overview} onChange={(e) => set('overview', e.target.value)} rows={4} className={`mt-1 ${input} h-auto py-2`} />
          </label>
        </div>

        {/* Kategoriler */}
        <div className="mt-4">
          <p className="text-xs font-medium text-zinc-300">Kategoriler</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() =>
                  set('categories', draft.categories.includes(cat)
                    ? draft.categories.filter((c) => c !== cat)
                    : [...draft.categories, cat])
                }
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  draft.categories.includes(cat)
                    ? 'border-[#ff4d1c] bg-[#ff4d1c]/20 text-[#ff8a5c]'
                    : 'border-white/10 bg-white/5 text-zinc-400 hover:bg-white/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Video kaynakları */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[#ff4d1c]/30 bg-[#ff4d1c]/5 p-4">
            <h3 className="text-xs font-bold text-[#ff8a5c]">Türkçe Dublaj Kaynakları</h3>
            <label className="mt-2 block text-xs text-zinc-300">
              Video URL (MP4 / HLS .m3u8)
              <input value={draft.dub_video_url} onChange={(e) => set('dub_video_url', e.target.value)} className={`mt-1 ${input}`} />
            </label>
            <label className="mt-2 block text-xs text-zinc-300">
              Embed URL (iframe)
              <input value={draft.dub_embed_url} onChange={(e) => set('dub_embed_url', e.target.value)} className={`mt-1 ${input}`} />
            </label>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-xs font-bold text-zinc-300">Orijinal Dil Kaynakları</h3>
            <label className="mt-2 block text-xs text-zinc-300">
              Video URL (MP4 / HLS .m3u8)
              <input value={draft.orig_video_url} onChange={(e) => set('orig_video_url', e.target.value)} className={`mt-1 ${input}`} />
            </label>
            <label className="mt-2 block text-xs text-zinc-300">
              Embed URL (iframe)
              <input value={draft.orig_embed_url} onChange={(e) => set('orig_embed_url', e.target.value)} className={`mt-1 ${input}`} />
            </label>
          </div>
        </div>

        <label className="mt-4 flex items-center gap-2 text-xs text-zinc-300">
          <input type="checkbox" checked={draft.featured} onChange={(e) => set('featured', e.target.checked)} className="size-4 accent-[#ff4d1c]" />
          Vitrinde göster (featured)
        </label>

        {/* Oyuncular */}
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-zinc-300">Oyuncu Kadrosu</p>
            <button
              type="button"
              onClick={() => set('cast_members', [...draft.cast_members, { name: '', photo_url: '', role: '' }])}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#ff8a5c] transition hover:text-white"
            >
              <Plus className="size-3" aria-hidden="true" />
              Oyuncu Ekle
            </button>
          </div>
          <div className="mt-2 space-y-2">
            {draft.cast_members.map((member, i) => (
              <div key={i} className="flex gap-2">
                <input
                  value={member.name}
                  onChange={(e) => {
                    const arr = [...draft.cast_members]
                    arr[i] = { ...member, name: e.target.value }
                    set('cast_members', arr)
                  }}
                  placeholder="İsim"
                  className={input}
                />
                <input
                  value={member.photo_url}
                  onChange={(e) => {
                    const arr = [...draft.cast_members]
                    arr[i] = { ...member, photo_url: e.target.value }
                    set('cast_members', arr)
                  }}
                  placeholder="Foto URL (yuvarlak)"
                  className={input}
                />
                <input
                  value={member.role}
                  onChange={(e) => {
                    const arr = [...draft.cast_members]
                    arr[i] = { ...member, role: e.target.value }
                    set('cast_members', arr)
                  }}
                  placeholder="Rol"
                  className={input}
                />
                <button
                  type="button"
                  onClick={() => set('cast_members', draft.cast_members.filter((_, j) => j !== i))}
                  className="shrink-0 rounded-xl border border-red-500/30 px-3 text-red-400 transition hover:bg-red-500/10"
                  aria-label="Oyuncuyu kaldır"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
        {message && <p className="mt-4 text-sm text-emerald-400">{message}</p>}
        <button
          type="button"
          onClick={save}
          disabled={saving || !draft.title.trim()}
          className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl btn-cinema px-6 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
          Kaydet
        </button>
      </section>

      {/* Mevcut içerikler */}
      <section className="rounded-2xl border border-white/10 p-5 glass">
        <h2 className="text-sm font-bold text-white">Eklenen İçerikler ({existing.length})</h2>
        {existing.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-500">Henüz içerik eklenmedi.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {existing.map((t) => (
              <div key={t.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/5 px-3 py-2">
                {t.poster_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.poster_url} alt="" className="h-12 w-8 rounded object-cover" />
                ) : (
                  <span className="h-12 w-8 rounded bg-white/10" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white">{t.title}</span>
                  <span className="block text-xs text-zinc-500">
                    {t.kind === 'series' ? 'Dizi' : 'Film'} · {t.status === 'upcoming' ? 'Yakında' : 'Yayında'}
                    {t.featured ? ' · Vitrin' : ''}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => remove(t.id)}
                  className="rounded-lg border border-red-500/30 p-2 text-red-400 transition hover:bg-red-500/10"
                  aria-label="Sil"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

/* ---------------- REKLAMLAR ---------------- */

function AdsTab() {
  const [ads, setAds] = useState<Ad[]>([])
  const [prerollEnabled, setPrerollEnabled] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const res = await fetch('/api/cinema/admin/ads', {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ action: 'list' }),
    })
    const json = await res.json()
    setLoading(false)
    if (json.error) {
      setError(json.error)
      return
    }
    setAds(json.ads ?? [])
    setPrerollEnabled(!!json.prerollEnabled)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function saveAd(payload: Partial<Ad> & { type: Ad['type'] }) {
    setError(null)
    const res = await fetch('/api/cinema/admin/ads', {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ action: 'save', payload }),
    })
    const json = await res.json()
    if (json.error) setError(json.error)
    else load()
  }

  async function removeAd(id: string) {
    await fetch('/api/cinema/admin/ads', {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ action: 'delete', payload: { id } }),
    })
    load()
  }

  async function togglePreroll(enabled: boolean) {
    setPrerollEnabled(enabled)
    await fetch('/api/cinema/admin/ads', {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ action: 'togglePreroll', payload: { enabled } }),
    })
  }

  if (loading) return <p className="text-sm text-zinc-400">Yükleniyor...</p>

  return (
    <div className="space-y-8">
      {error && <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      {/* Pre-Roll */}
      <section className="rounded-2xl border border-white/10 p-5 glass">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">1. Film Başı Reklam (Pre-Roll)</h2>
          <label className="flex items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={prerollEnabled}
              onChange={(e) => togglePreroll(e.target.checked)}
              className="size-4 accent-[#ff4d1c]"
            />
            {prerollEnabled ? 'Aktif' : 'Kapalı'}
          </label>
        </div>
        <PrerollForm ads={ads.filter((a) => a.type === 'preroll')} onSave={saveAd} onRemove={removeAd} />
      </section>

      {/* Banner */}
      <section className="rounded-2xl border border-white/10 p-5 glass">
        <h2 className="text-sm font-bold text-white">2. Site İçi Banner Reklam</h2>
        <BannerForm ads={ads.filter((a) => a.type !== 'preroll')} onSave={saveAd} onRemove={removeAd} />
      </section>
    </div>
  )
}

const input = 'h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff4d1c]/60 focus:outline-none'

function PrerollForm({ ads, onSave, onRemove }: { ads: Ad[]; onSave: (a: Partial<Ad> & { type: Ad['type'] }) => void; onRemove: (id: string) => void }) {
  const [vast, setVast] = useState('')
  const [video, setVideo] = useState('')
  const [click, setClick] = useState('')

  return (
    <div className="mt-4 space-y-4">
      {ads.map((ad) => (
        <div key={ad.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/5 px-3 py-2">
          <span className="min-w-0 flex-1 truncate text-xs text-zinc-300">
            {ad.video_url ? `Video: ${ad.video_url}` : ad.vast_code ? 'VAST kodu kayıtlı' : 'Boş reklam'}
            {ad.click_url ? ` → ${ad.click_url}` : ''}
          </span>
          <button
            type="button"
            onClick={() => onSave({ ...ad, active: !ad.active })}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${ad.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-zinc-400'}`}
          >
            {ad.active ? 'Açık' : 'Kapalı'}
          </button>
          <button type="button" onClick={() => onRemove(ad.id)} className="rounded-lg border border-red-500/30 p-2 text-red-400 transition hover:bg-red-500/10" aria-label="Sil">
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </div>
      ))}
      <div className="grid gap-3 md:grid-cols-3">
        <label className="text-xs text-zinc-300">
          VAST Reklam Kodu
          <textarea value={vast} onChange={(e) => setVast(e.target.value)} rows={3} className={`mt-1 ${input} h-auto py-2 font-mono text-[11px]`} />
        </label>
        <label className="text-xs text-zinc-300">
          veya MP4 Video Linki
          <input value={video} onChange={(e) => setVideo(e.target.value)} className={`mt-1 ${input}`} placeholder="https://... /reklam.mp4" />
        </label>
        <label className="text-xs text-zinc-300">
          Tıklama Yönlendirme URL
          <input value={click} onChange={(e) => setClick(e.target.value)} className={`mt-1 ${input}`} placeholder="https://..." />
        </label>
      </div>
      <button
        type="button"
        onClick={() => {
          onSave({ type: 'preroll', vast_code: vast || null, video_url: video || null, click_url: click || null, active: true })
          setVast('')
          setVideo('')
          setClick('')
        }}
        disabled={!vast && !video}
        className="inline-flex h-10 items-center gap-2 rounded-xl btn-cinema px-5 text-sm font-semibold text-white disabled:opacity-50"
      >
        <Plus className="size-4" aria-hidden="true" />
        Pre-Roll Reklam Ekle
      </button>
    </div>
  )
}

function BannerForm({ ads, onSave, onRemove }: { ads: Ad[]; onSave: (a: Partial<Ad> & { type: Ad['type'] }) => void; onRemove: (id: string) => void }) {
  const [kind, setKind] = useState<'banner_html' | 'banner_image'>('banner_image')
  const [placement, setPlacement] = useState<Ad['placement']>('home_top')
  const [html, setHtml] = useState('')
  const [image, setImage] = useState('')
  const [click, setClick] = useState('')

  const placementLabel: Record<Ad['placement'], string> = {
    home_top: 'Ana Sayfa Üstü',
    sidebar: 'Yan Menü',
    below_player: 'Oynatıcı Altı',
  }

  return (
    <div className="mt-4 space-y-4">
      {ads.map((ad) => (
        <div key={ad.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/5 px-3 py-2">
          <span className="min-w-0 flex-1 truncate text-xs text-zinc-300">
            {placementLabel[ad.placement]} · {ad.type === 'banner_html' ? 'HTML/Script' : 'Görsel'}
          </span>
          <button
            type="button"
            onClick={() => onSave({ ...ad, active: !ad.active })}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${ad.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-zinc-400'}`}
          >
            {ad.active ? 'Açık' : 'Kapalı'}
          </button>
          <button type="button" onClick={() => onRemove(ad.id)} className="rounded-lg border border-red-500/30 p-2 text-red-400 transition hover:bg-red-500/10" aria-label="Sil">
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </div>
      ))}

      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-xs text-zinc-300">
          Konum
          <select value={placement} onChange={(e) => setPlacement(e.target.value as Ad['placement'])} className={`mt-1 ${input}`}>
            <option value="home_top">Ana Sayfa Üstü</option>
            <option value="sidebar">Yan Menü</option>
            <option value="below_player">Oynatıcı Altı</option>
          </select>
        </label>
        <label className="text-xs text-zinc-300">
          Tür
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={`mt-1 ${input}`}>
            <option value="banner_image">Görsel + Link</option>
            <option value="banner_html">HTML / Script Kodu</option>
          </select>
        </label>
        {kind === 'banner_image' ? (
          <>
            <label className="text-xs text-zinc-300">
              Görsel URL
              <input value={image} onChange={(e) => setImage(e.target.value)} className={`mt-1 ${input}`} placeholder="https://... /banner.png" />
            </label>
            <label className="text-xs text-zinc-300">
              Yönlendirme URL
              <input value={click} onChange={(e) => setClick(e.target.value)} className={`mt-1 ${input}`} placeholder="https://..." />
            </label>
          </>
        ) : (
          <label className="text-xs text-zinc-300 md:col-span-2">
            HTML / Script Kodu
            <textarea value={html} onChange={(e) => setHtml(e.target.value)} rows={4} className={`mt-1 ${input} h-auto py-2 font-mono text-[11px]`} />
          </label>
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          if (kind === 'banner_image' && !image) return
          if (kind === 'banner_html' && !html) return
          onSave({ type: kind, placement, image_url: image || null, html_code: html || null, click_url: click || null, active: true })
          setImage('')
          setHtml('')
          setClick('')
        }}
        className="inline-flex h-10 items-center gap-2 rounded-xl btn-cinema px-5 text-sm font-semibold text-white"
      >
        <Plus className="size-4" aria-hidden="true" />
        Banner Reklam Ekle
      </button>
    </div>
  )
}
