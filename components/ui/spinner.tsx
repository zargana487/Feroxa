import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

type SpinnerProps = {
  label?: string
  className?: string
}

export function Spinner({ label = 'Yükleniyor...', className }: SpinnerProps) {
  return (
    <div role="status" className={cn('flex flex-col items-center justify-center gap-3 text-sm text-muted-foreground', className)}>
      <Loader2 className="size-6 animate-spin text-foreground" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

export function FullScreenSpinner({ label }: { label?: string }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-black px-6">
      <Spinner label={label} />
    </main>
  )
}
