import { Crown } from 'lucide-react'
import styles from '@/components/profile/profile-effect.module.css'
import type { ProfileEffectId } from '@/lib/effects'
import { cn } from '@/lib/utils'

const PARTICLE_EFFECTS: ReadonlySet<ProfileEffectId> = new Set(['radioactive', 'fire', 'snow', 'sakura'])

// Fixed values keep server and client markup identical.
const PARTICLES = Array.from({ length: 14 }, (_, index) => ({
  left: `${(index * 37) % 100}%`,
  delay: `-${((index * 0.7) % 6).toFixed(2)}s`,
  duration: `${(5 + (index % 5)).toFixed(1)}s`,
  size: `${4 + ((index * 3) % 5)}px`,
}))

type ProfileEffectProps = {
  effect: ProfileEffectId
}

export function ProfileEffect({ effect }: ProfileEffectProps) {
  return (
    <div aria-hidden="true" className={cn(styles.effect, styles[effect])}>
      {effect === 'golden-crown' && <Crown className={styles.crown} />}
      {PARTICLE_EFFECTS.has(effect) &&
        PARTICLES.map((particle, index) => (
          <span
            key={index}
            className={styles.particle}
            style={{
              left: particle.left,
              width: particle.size,
              height: particle.size,
              animationDelay: particle.delay,
              animationDuration: particle.duration,
            }}
          />
        ))}
    </div>
  )
}
