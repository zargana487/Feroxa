import { Music, Volume2, VolumeX } from 'lucide-react'

type AudioControlProps = {
  title: string | null
  muted: boolean
  volume: number
  onToggleMute: () => void
  onVolumeChange: (volume: number) => void
}

export function AudioControl({ title, muted, volume, onToggleMute, onVolumeChange }: AudioControlProps) {
  const silent = muted || volume === 0

  return (
    <div className="fixed left-4 top-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-border bg-card/70 p-1.5 pr-4 backdrop-blur-xl">
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Arka plan müziğinin sesini aç' : 'Arka plan müziğini sessize al'}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-foreground transition hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
      >
        {silent ? <VolumeX className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={volume}
        onChange={(event) => onVolumeChange(Number(event.target.value))}
        aria-label="Müzik sesi"
        className="h-1 w-20 shrink-0 cursor-pointer accent-foreground sm:w-24"
      />
      {title && (
        <span className="hidden min-w-0 items-center gap-1.5 text-xs text-muted-foreground sm:flex">
          <Music className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="max-w-40 truncate">{title}</span>
        </span>
      )}
    </div>
  )
}
