'use client'

import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type NavigatorWithStandalone = Navigator & { standalone?: boolean }

const DISMISSED_STORAGE_KEY = 'feroxabot_v1_install_dismissed'
const LEGACY_DISMISSED_STORAGE_KEY = 'feroxa-bot-install-dismissed'
const IOS_INSTALL_STEPS = [
  "Safari'nin alt çubuğundaki Paylaş simgesine dokun.",
  "Listeyi kaydır ve 'Ana Ekrana Ekle' seçeneğini seç.",
  "Sağ üstteki 'Ekle' düğmesine dokun.",
] as const

export function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [isIos, setIsIos] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const [isIosGuideOpen, setIsIosGuideOpen] = useState(false)

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as NavigatorWithStandalone).standalone === true
    const wasDismissed =
      window.localStorage.getItem(DISMISSED_STORAGE_KEY) === 'true' ||
      window.localStorage.getItem(LEGACY_DISMISSED_STORAGE_KEY) === 'true'
    if (isStandalone || wasDismissed) return

    const isIosDevice =
      /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    setIsIos(isIosDevice)
    setIsVisible(isIosDevice)

    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
      setIsVisible(true)
    }

    function handleAppInstalled() {
      setInstallEvent(null)
      setIsVisible(false)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  useEffect(() => {
    if (!isIosGuideOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsIosGuideOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isIosGuideOpen])

  function dismiss() {
    window.localStorage.setItem(DISMISSED_STORAGE_KEY, 'true')
    setIsVisible(false)
    setIsIosGuideOpen(false)
  }

  async function handleInstall() {
    if (isIos) {
      setIsIosGuideOpen(true)
      return
    }
    if (!installEvent) return

    await installEvent.prompt()
    const { outcome } = await installEvent.userChoice
    setInstallEvent(null)
    if (outcome === 'accepted') setIsVisible(false)
  }

  if (!isVisible && !isIosGuideOpen) return null

  return (
    <>
      {isVisible && (
        <section
          aria-labelledby="install-prompt-title"
          className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-md rounded-2xl border border-border bg-black/95 p-4 shadow-2xl backdrop-blur-xl pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
              <Download className="size-5 text-foreground" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="install-prompt-title" className="text-sm font-semibold text-foreground">
                {"Feroxa Bot'u Yükle"}
              </h2>
              <p className="mt-0.5 break-words text-xs leading-5 text-muted-foreground">
                Ana ekranına ekleyerek uygulama gibi hızlıca kullan.
              </p>
            </div>
            <button
              type="button"
              onClick={handleInstall}
              className="h-9 shrink-0 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Yükle
            </button>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Kapat"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {isIosGuideOpen && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-2xl"
          >
            <h2 id="ios-install-title" className="text-base font-semibold text-foreground">
              {"Feroxa Bot'u Ana Ekrana Ekle"}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">Paylaş → Ana Ekrana Ekle</p>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
              {IOS_INSTALL_STEPS.map((step) => (
                <li key={step} className="break-words">
                  {step}
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => setIsIosGuideOpen(false)}
              className="mt-6 h-10 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Tamam
            </button>
          </div>
        </div>
      )}
    </>
  )
}
