'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { VideoPlayer, EmbedPlayer } from './video-player'
import type { Ad, Title } from '@/lib/cinema/types'
import { Loader2, X } from 'lucide-react'

type Language = 'dub' | 'orig'

interface WatchState {
  watched: boolean
  inList: boolean
  myScore: number | null
  signedIn: boolean
}

export function WatchExperience({ title, preroll }: { title: Title; preroll: Ad | null }) {
  const [language, setLanguage] = useState<Language>('dub')
  const [prerollDone, setPrerollDone] = useState(!preroll)
  const [watch, setWatch] = useState<WatchState>({ watched: false, inList: false, myScore: null, signedIn: false })
  const [shareMsg, setShareMsg] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return
      setWatch((w) => ({ ...w, signedIn: true }))
      const [watchedRes, listRes, ratingRes] = await Promise.all([
        supabase.from('watch_events').select('title_id').eq('user_id', data.user.id).eq('title_id', title.id).maybeSingle(),
        supabase.from('watchlist').select('title_id').eq('user_id', data.user.id).eq('title_id', title.id).maybeSingle(),
        supabase.from('ratings').select('score').eq('user_id', data.user.id).eq('title_id', title.id).maybeSingle(),
      ])
      setWatch({
        watched: !!watchedRes.data,
        inList: !!listRes.data,
        myScore: ratingRes.data?.score ?? null,
        signedIn: true,
      })
    })
  }, [title.id])

  const dubSource = title.dub_video_url || title.dub_embed_url
  const origSource = title.orig_video_url || title.orig_embed_url
  const activeSource = language === 'dub' ? dubSource : origSource
  const activeEmbed = language === 'dub' ? title.dub_embed_url : title.orig_embed_url
  const activeDirect = language === 'dub' ? title.dub_video_url : title.orig_video_url

  async function handleWatched() {
    if (!watch.signedIn) return
    const supabase = createClient()
    const { error } = await supabase.rpc('mark_watched', { p_title_id: title.id })
    if (!error) setWatch((w) => ({ ...w, watched: true }))
  }

  async function toggleList() {
    if (!watch.signedIn) return
    const supabase = createClient()
    if (watch.inList) {
      await supabase.from('watchlist').delete().eq('user_id', (await supabase.auth.getUser()).data.user!.id).eq('title_id', title.id)
      setWatch((w) => ({ ...w, inList: false }))
    } else {
      await supabase.from('watchlist').insert({ title_id: title.id })
      setWatch((w) => ({ ...w, inList: true }))
    }
  }

  async function rate(score: number) {
    if (!watch.signedIn) return
    const supabase = createClient()
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return
    await supabase.from('ratings').upsert(
      { user_id: userData.user.id, title_id: title.id, score },
      { onConflict: 'user_id,title_id' }
    )
    setWatch((w) => ({ ...w, myScore: score }))
  }

  async function share() {
    await navigator.clipboard.writeText(window.location.href)
    setShareMsg('Bağlantı kopyalandı!')
    setTimeout(() => setShareMsg(null), 2000)
  }

  const hasDub = !!dubSource
  const hasOrig = !!origSource

  return (
    <div className="space-y-4">
      {/* Dil sekmeleri */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setLanguage('dub')}
          disabled={!hasDub}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            language === 'dub'
              ? 'btn-cinema text-white'
              : 'border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10 disabled:opacity-40'
          }`}
        >
          Türkçe Dublaj
        </button>
        <button
          type="button"
          onClick={() => setLanguage('orig')}
          disabled={!hasOrig}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            language === 'orig'
              ? 'btn-cinema text-white'
              : 'border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10 disabled:opacity-40'
          }`}
        >
          Orijinal Dil / Altyazılı
        </button>
      </div>

      {/* Oynatıcı */}
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black">
        {!prerollDone && preroll ? (
          <PrerollLayer ad={preroll} onDone={() => setPrerollDone(true)} />
        ) : activeSource ? (
          activeEmbed ? (
            <EmbedPlayer src={activeEmbed} title={title.title} />
          ) : (
            <VideoPlayer src={activeDirect!} poster={title.backdrop_url ?? title.poster_url} />
          )
        ) : (
          <div className="grid size-full place-items-center text-sm text-zinc-500">
            Bu dil için video kaynağı henüz eklenmedi.
          </div>
        )}
      </div>

      {/* Aksiyon çubuğu */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 p-4 glass">
        <button
          type="button"
          onClick={handleWatched}
          disabled={!watch.signedIn || watch.watched}
          className="inline-flex h-10 items-center gap-2 rounded-xl btn-cinema px-5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {watch.watched ? 'İzledin ✓' : 'İzledim'}
        </button>
        <button
          type="button"
          onClick={toggleList}
          disabled={!watch.signedIn}
          className="inline-flex h-10 items-center rounded-xl border border-white/10 bg-white/5 px-5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-60"
        >
          {watch.inList ? 'Listede ✓' : 'Listeye Ekle'}
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-zinc-400">Feroxa Puanı:</span>
          <div className="flex gap-1">
            {[2, 4, 6, 8, 10].map((score) => (
              <button
                key={score}
                type="button"
                onClick={() => rate(score)}
                disabled={!watch.signedIn}
                className={`size-8 rounded-lg text-xs font-bold transition ${
                  watch.myScore !== null && watch.myScore >= score
                    ? 'bg-[#ff4d1c] text-white'
                    : 'bg-white/5 text-zinc-400 hover:bg-white/10'
                } disabled:opacity-40`}
              >
                {score}
              </button>
            ))}
          </div>
          {watch.myScore !== null && <span className="text-xs text-zinc-400">Puanın: {watch.myScore}/10</span>}
        </div>

        <button
          type="button"
          onClick={share}
          className="ml-auto inline-flex h-10 items-center rounded-xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-zinc-300 transition hover:bg-white/10"
        >
          Paylaş
        </button>
        {shareMsg && <span className="text-xs text-emerald-400">{shareMsg}</span>}
        {!watch.signedIn && <span className="text-xs text-amber-400">İzlemek, puanlamak ve listeye eklemek için giriş yapmalısın.</span>}
      </div>
    </div>
  )
}

function PrerollLayer({ ad, onDone }: { ad: Ad; onDone: () => void }) {
  const [countdown, setCountdown] = useState(5)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    timer.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          if (timer.current) clearInterval(timer.current)
          return 0
        }
        return c - 1
      })
    }, 1000)
    return () => {
      if (timer.current) clearInterval(timer.current)
    }
  }, [])

  return (
    <div className="relative size-full bg-black">
      {ad.video_url ? (
        <VideoPlayer src={ad.video_url} autoPlay onEnded={onDone} />
      ) : (
        <div className="grid size-full place-items-center text-zinc-400">
          <Loader2 className="size-6 animate-spin" aria-hidden="true" />
        </div>
      )}
      {ad.click_url && (
        <a
          href={ad.click_url}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute inset-0 z-10"
          aria-label="Reklam bağlantısı"
        />
      )}
      {countdown === 0 && (
        <button
          type="button"
          onClick={onDone}
          className="absolute right-3 top-3 z-20 inline-flex items-center gap-1 rounded-lg bg-black/80 px-3 py-1.5 text-xs font-bold text-white backdrop-blur"
        >
          <X className="size-3" aria-hidden="true" />
          Reklamı Kapat
        </button>
      )}
      {countdown > 0 && (
        <span className="absolute left-3 top-3 z-20 rounded-lg bg-black/80 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
          Reklam · {countdown} sn
        </span>
      )}
    </div>
  )
}
