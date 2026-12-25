'use client'

import React, { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { CinemaNav } from '@/components/cinema/cinema-nav'
import { SiteFooterCinema } from '@/components/cinema/site-footer-cinema'
import {
  Calendar,
  Edit3,
  Film,
  CheckCircle2,
  Save,
  X,
  Loader2,
  User as UserIcon,
} from 'lucide-react'

interface ProfileData {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  bio: string | null
  is_admin: boolean
  watch_count: number
  completed_count: number
  created_at: string
}

// Discord tarzı sadece görsel SVG rozetler (Metin yok, üzerine gelince title ile açıklama çıkar)
function BadgeIcon({ type }: { type: 'admin' | 'first' | 'bronze' | 'silver' | 'gold' | 'diamond' }) {
  if (type === 'admin') {
    return (
      <span title="Feroxa Yönetici" className="group relative inline-flex cursor-pointer items-center justify-center rounded-lg bg-sky-500/15 p-1.5 ring-1 ring-sky-400/40 transition hover:scale-110">
        <svg viewBox="0 0 24 24" className="size-5 text-sky-400" fill="currentColor">
          <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z" />
        </svg>
      </span>
    )
  }
  if (type === 'diamond') {
    return (
      <span title="50+ Film Bitiren Efsane" className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-cyan-500/15 p-1.5 ring-1 ring-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.4)] transition hover:scale-110">
        <svg viewBox="0 0 24 24" className="size-5 text-cyan-300" fill="currentColor">
          <path d="M19 3H5L2 9l10 12L22 9l-3-6zM9.62 8l1.5-3h1.76l1.5 3H9.62zM11 10v6.68L5.44 10H11zm2 0h5.56L13 16.68V10zm6.26-2h-2.65l-1.5-3h2.65l1.5 3zM6.24 5h2.65l-1.5 3H4.74l1.5-3z" />
        </svg>
      </span>
    )
  }
  if (type === 'gold') {
    return (
      <span title="20+ Film Bitiren Sinema Tutkunu" className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-amber-500/15 p-1.5 ring-1 ring-amber-400/50 shadow-[0_0_10px_rgba(251,191,36,0.35)] transition hover:scale-110">
        <svg viewBox="0 0 24 24" className="size-5 text-amber-400" fill="currentColor">
          <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
        </svg>
      </span>
    )
  }
  if (type === 'silver') {
    return (
      <span title="5+ Film Bitiren İzleyici" className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-slate-300/15 p-1.5 ring-1 ring-slate-300/40 transition hover:scale-110">
        <svg viewBox="0 0 24 24" className="size-5 text-slate-200" fill="currentColor">
          <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
        </svg>
      </span>
    )
  }
  return (
    <span title="İlk Filmini Bitiren Üye" className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-orange-500/15 p-1.5 ring-1 ring-orange-400/40 transition hover:scale-110">
      <svg viewBox="0 0 24 24" className="size-5 text-orange-400" fill="currentColor">
        <path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z" />
      </svg>
    </span>
  )
}

export function PublicProfileLoader({ username }: { username: string }) {
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [isOwner, setIsOwner] = useState(false)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editForm, setEditForm] = useState({ display_name: '', avatar_url: '', bio: '' })

  useEffect(() => {
    loadProfile()
  }, [username])

  async function loadProfile() {
    setLoading(true)
    const supabase = createClient()

    const [{ data: prof }, { data: authData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('username', username).maybeSingle(),
      supabase.auth.getUser(),
    ])

    if (prof) {
      setProfile(prof as ProfileData)
      setEditForm({
        display_name: prof.display_name ?? '',
        avatar_url: prof.avatar_url ?? '',
        bio: prof.bio ?? '',
      })
      if (authData?.user && authData.user.id === prof.id) {
        setIsOwner(true)
      }
    }
    setLoading(false)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!profile) return
    setSaving(true)
    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: editForm.display_name.trim() || null,
        avatar_url: editForm.avatar_url.trim() || null,
        bio: editForm.bio.trim() || null,
      })
      .eq('id', profile.id)

    setSaving(false)
    if (!error) {
      setEditing(false)
      loadProfile()
    }
  }

  const completed = profile?.completed_count ?? 0
  const earnedBadges: Array<'admin' | 'first' | 'silver' | 'gold' | 'diamond'> = []
  if (profile?.is_admin) earnedBadges.push('admin')
  if (completed >= 1) earnedBadges.push('first')
  if (completed >= 5) earnedBadges.push('silver')
  if (completed >= 20) earnedBadges.push('gold')
  if (completed >= 50) earnedBadges.push('diamond')

  return (
    <div className="flex min-h-dvh flex-col bg-background text-white">
      <CinemaNav />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        {loading ? (
          <div className="flex min-h-[45vh] items-center justify-center">
            <Loader2 className="size-8 animate-spin text-sky-400" />
          </div>
        ) : !profile ? (
          <div className="rounded-3xl border border-sky-500/20 p-12 text-center glass">
            <UserIcon className="mx-auto size-12 text-slate-500" />
            <h1 className="mt-4 text-2xl font-bold">Profil Bulunamadı</h1>
            <p className="mt-2 text-sm text-slate-400">@{username} adında bir üye bulunmuyor.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-sky-500/20 glass">
            {/* Üst Kapak Şeridi */}
            <div className="h-32 bg-gradient-to-r from-sky-900/70 via-blue-900/60 to-slate-900" />

            <div className="px-6 pb-8 sm:px-8">
              <div className="-mt-14 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="flex items-end gap-4">
                  {profile.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.avatar_url}
                      alt={profile.username}
                      className="size-24 rounded-2xl border-4 border-[#081021] object-cover shadow-xl sm:size-28"
                    />
                  ) : (
                    <div className="grid size-24 place-items-center rounded-2xl border-4 border-[#081021] bg-slate-800 text-3xl font-bold text-sky-400 shadow-xl sm:size-28">
                      {profile.username.slice(0, 1).toUpperCase()}
                    </div>
                  )}

                  <div className="pb-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-bold text-white">
                        {profile.display_name || profile.username}
                      </h1>
                      {/* Discord Tarzı Sadece Görsel Rozet Kutusu */}
                      {earnedBadges.length > 0 && (
                        <div className="flex items-center gap-1.5 rounded-xl border border-sky-500/20 bg-slate-950/80 px-2 py-1">
                          {earnedBadges.map((b) => (
                            <BadgeIcon key={b} type={b} />
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="text-sm text-slate-400">@{profile.username}</p>
                  </div>
                </div>

                {isOwner && !editing && (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-4 text-sm font-medium text-sky-300 transition hover:bg-sky-500/20"
                  >
                    <Edit3 className="size-4" /> Profili Düzenle
                  </button>
                )}
              </div>

              {/* Bio ve İstatistikler */}
              {!editing ? (
                <div className="mt-6 space-y-6">
                  <div className="rounded-2xl border border-sky-500/15 bg-slate-950/50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Hakkında (Bio)</p>
                    <p className="mt-1.5 text-sm text-slate-200">
                      {profile.bio || 'Henüz bir biyografi eklenmemiş.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-sky-500/15 bg-slate-950/50 p-4">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <CheckCircle2 className="size-4 text-emerald-400" />
                        <span>Tamamlanan Film</span>
                      </div>
                      <p className="mt-1 text-2xl font-bold text-white">{completed}</p>
                    </div>

                    <div className="rounded-2xl border border-sky-500/15 bg-slate-950/50 p-4">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <Film className="size-4 text-sky-400" />
                        <span>Toplam İzleme</span>
                      </div>
                      <p className="mt-1 text-2xl font-bold text-white">{profile.watch_count ?? 0}</p>
                    </div>

                    <div className="col-span-2 rounded-2xl border border-sky-500/15 bg-slate-950/50 p-4 sm:col-span-1">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <Calendar className="size-4 text-sky-400" />
                        <span>Katılım Tarihi</span>
                      </div>
                      <p className="mt-1 text-base font-bold text-white">
                        {new Date(profile.created_at).toLocaleDateString('tr-TR', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSave} className="mt-6 space-y-4 rounded-2xl border border-sky-500/20 bg-slate-950/70 p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-white">Profil Bilgilerini Güncelle</h2>
                    <button type="button" onClick={() => setEditing(false)} className="text-slate-400 hover:text-white">
                      <X className="size-5" />
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Görünen Ad</label>
                    <input
                      value={editForm.display_name}
                      onChange={(e) => setEditForm({ ...editForm, display_name: e.target.value })}
                      placeholder="Görünen isminiz"
                      className="h-10 w-full rounded-xl border border-sky-500/20 bg-black px-3 text-sm text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Profil Fotoğrafı (Avatar) URL</label>
                    <input
                      value={editForm.avatar_url}
                      onChange={(e) => setEditForm({ ...editForm, avatar_url: e.target.value })}
                      placeholder="https://... (Görsel bağlantısı)"
                      className="h-10 w-full rounded-xl border border-sky-500/20 bg-black px-3 text-sm text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Biyografi (Bio)</label>
                    <textarea
                      rows={3}
                      maxLength={240}
                      value={editForm.bio}
                      onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                      placeholder="Kendinizden ve sevdiğiniz film türlerinden bahsedin..."
                      className="w-full rounded-xl border border-sky-500/20 bg-black p-3 text-sm text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex h-10 items-center gap-2 rounded-xl btn-cinema px-5 text-sm font-semibold text-white"
                  >
                    <Save className="size-4" />
                    {saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </main>

      <SiteFooterCinema />
    </div>
  )
}
