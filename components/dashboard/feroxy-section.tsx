'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import { FeroxyProgress } from '@/components/feroxy/feroxy-progress'
import {
  DEFAULT_PROFILE_STYLE,
  fontFamilyFor,
  PROFILE_FONTS,
  type ProfileStyle,
} from '@/lib/feroxy'
import { saveProfileStyle } from '@/lib/feroxy-client'
import type { Profile, WalletSnapshot } from '@/lib/types'
import { cn } from '@/lib/utils'

type FeroxySectionProps = {
  wallet: WalletSnapshot
  profile: Profile
  onChanged: () => void
}

const BUTTON =
  'inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function FeroxySection({ wallet, profile, onChanged }: FeroxySectionProps) {
  const { feroxy } = wallet
  const [style, setStyle] = useState<ProfileStyle>({ ...DEFAULT_PROFILE_STYLE, ...(profile.style ?? {}) })
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  function update<K extends keyof ProfileStyle>(key: K, value: ProfileStyle[K]) {
    setStyle((current) => ({ ...current, [key]: value }))
  }

  async function save() {
    setPending(true)
    setFeedback(null)
    const result = await saveProfileStyle(style)
    setPending(false)
    if (!result.ok) {
      setFeedback(result.message)
      return
    }
    setFeedback('Feroxy görünüm ayarların kaydedildi.')
    onChanged()
  }

  return (
    <div className="flex flex-col gap-6">
      {feroxy.tier ? (
        <FeroxyProgress status={feroxy} />
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl border border-border p-5">
          <p className="text-sm text-muted-foreground">
            Henüz Feroxy üyeliğin yok. Özel yazı tipleri, neon parlama, hareketli arka plan, imleç izi ve evrimleşen rozet için
            Feroxy&apos;ye katıl.
          </p>
          <Link href="/feroxy" className={cn(BUTTON, 'w-fit')}>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Feroxy&apos;yi Keşfet
          </Link>
        </div>
      )}

      <fieldset disabled={!feroxy.active || pending} className="flex flex-col gap-5 disabled:opacity-50">
        <legend className="mb-2 text-sm font-semibold">Profil görünümü (Feroxy)</legend>

        <div className="flex flex-col gap-2">
          <label htmlFor="feroxy-font" className="text-xs font-medium text-muted-foreground">
            Yazı tipi
          </label>
          <select
            id="feroxy-font"
            value={style.font ?? ''}
            onChange={(event) => update('font', event.target.value || null)}
            className="rounded-xl border border-border bg-background px-3 py-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
          >
            <option value="">Varsayılan</option>
            {PROFILE_FONTS.map((font) => (
              <option key={font.id} value={font.id}>
                {font.label}
              </option>
            ))}
          </select>
          <p
            className={cn('rounded-xl border border-border px-4 py-3 text-xl', style.glow && 'feroxy-neon')}
            style={{
              fontFamily: fontFamilyFor(style.font),
              ...(style.glow ? ({ '--glow': style.glowColor } as React.CSSProperties) : {}),
            }}
          >
            {profile.display_name || profile.username}
          </p>
        </div>

        <ToggleRow
          id="glow"
          label="Neon isim parlaması (Glow)"
          checked={style.glow}
          color={style.glowColor}
          onToggle={(value) => update('glow', value)}
          onColor={(value) => update('glowColor', value)}
        />
        <ToggleRow
          id="frame"
          label="Parlayan profil çerçevesi"
          checked={style.frame}
          color={style.frameColor}
          onToggle={(value) => update('frame', value)}
          onColor={(value) => update('frameColor', value)}
        />
        <ToggleRow
          id="cursor"
          label="İmleç parıltısı (Cursor Trail)"
          checked={style.cursorTrail}
          color={style.cursorColor}
          onToggle={(value) => update('cursorTrail', value)}
          onColor={(value) => update('cursorColor', value)}
        />

        <p className="text-xs text-muted-foreground">
          Hareketli GIF / video avatar ve arka plan: Profil ve Arka plan bölümlerinden bir .gif veya .mp4 / .webm bağlantısı ekle.
        </p>

        <div className="flex items-center gap-3">
          <button type="button" onClick={() => void save()} className={BUTTON}>
            Görünümü kaydet
          </button>
          {feedback && (
            <p role="status" className="text-sm text-muted-foreground">
              {feedback}
            </p>
          )}
        </div>
      </fieldset>
    </div>
  )
}

type ToggleRowProps = {
  id: string
  label: string
  checked: boolean
  color: string
  onToggle: (value: boolean) => void
  onColor: (value: string) => void
}

function ToggleRow({ id, label, checked, color, onToggle, onColor }: ToggleRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border px-4 py-3">
      <label htmlFor={`toggle-${id}`} className="flex cursor-pointer items-center gap-3 text-sm">
        <input
          id={`toggle-${id}`}
          type="checkbox"
          checked={checked}
          onChange={(event) => onToggle(event.target.checked)}
          className="h-4 w-4 accent-fuchsia-500"
        />
        {label}
      </label>
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        Renk
        <input
          type="color"
          value={color}
          onChange={(event) => onColor(event.target.value)}
          aria-label={`${label} rengi`}
          className="h-8 w-10 cursor-pointer rounded-md border border-border bg-transparent"
        />
      </label>
    </div>
  )
}
