'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { getShareLabel, getShareUrl } from '@/lib/share'

type CopyStatus = 'idle' | 'copied' | 'failed'

const STATUS_LABELS: Record<CopyStatus, string> = {
  idle: 'Kopyala',
  copied: 'Kopyalandı',
  failed: 'Kopyalanamadı',
}

type ShareLinkProps = {
  username: string
}

export function ShareLink({ username }: ShareLinkProps) {
  const [status, setStatus] = useState<CopyStatus>('idle')

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(getShareUrl(username))
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
    window.setTimeout(() => setStatus('idle'), 2000)
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <p className="truncate text-xs text-muted-foreground">{getShareLabel(username)}</p>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        {status === 'copied' ? (
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {STATUS_LABELS[status]}
      </button>
    </div>
  )
}
