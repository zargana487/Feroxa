import { useId } from 'react'
import { feroxyTierOfBadge } from '@/lib/badges'
import type { FeroxyTier } from '@/lib/feroxy'
import type { BadgeId } from '@/lib/types'
import { cn } from '@/lib/utils'

type BadgeIconProps = {
  id: BadgeId
  size?: number
  className?: string
}

function starPoints(cx: number, cy: number, outer: number, inner: number, points: number): string {
  const result: string[] = []
  for (let index = 0; index < points * 2; index += 1) {
    const radius = index % 2 === 0 ? outer : inner
    const angle = (Math.PI * index) / points - Math.PI / 2
    result.push(`${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`)
  }
  return result.join(' ')
}

const TIER_PALETTE: Record<Exclude<FeroxyTier, 'opal'>, { from: string; to: string; ring: string; letter: string }> = {
  bronze: { from: '#e9a566', to: '#8a4b12', ring: '#5c300a', letter: '#fff3e2' },
  silver: { from: '#f4f4f5', to: '#9ca3af', ring: '#52525b', letter: '#27272a' },
  gold: { from: '#fde68a', to: '#d97706', ring: '#78350f', letter: '#451a03' },
  emerald: { from: '#6ee7b7', to: '#047857', ring: '#064e3b', letter: '#ecfdf5' },
}

const STAR_OUTER = starPoints(16, 16, 15, 11.2, 8)
const SEAL_POINTS = starPoints(16, 16, 15, 12.6, 12)

// Tüm rozetler Feroxa Bot için özgün çizilmiş SVG'lerdir.
export function BadgeIcon({ id, size = 20, className }: BadgeIconProps) {
  const uid = useId().replace(/:/g, '')
  const grad = `g${uid}`
  const tier = feroxyTierOfBadge(id)

  const common = {
    viewBox: '0 0 32 32',
    width: size,
    height: size,
    role: 'img' as const,
    'aria-hidden': true,
    className: cn('shrink-0', tier === 'opal' && 'feroxy-opal-badge', className),
  }

  if (tier) {
    const isOpal = tier === 'opal'
    const palette = isOpal ? null : TIER_PALETTE[tier]
    return (
      <svg {...common}>
        <defs>
          {isOpal ? (
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#a5f3fc" />
              <stop offset="25%" stopColor="#f0abfc" />
              <stop offset="50%" stopColor="#fde68a" />
              <stop offset="75%" stopColor="#86efac" />
              <stop offset="100%" stopColor="#93c5fd" />
              <animateTransform
                attributeName="gradientTransform"
                type="rotate"
                from="0 .5 .5"
                to="360 .5 .5"
                dur="6s"
                repeatCount="indefinite"
              />
            </linearGradient>
          ) : (
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={palette?.from} />
              <stop offset="100%" stopColor={palette?.to} />
            </linearGradient>
          )}
        </defs>
        <polygon points={STAR_OUTER} fill={`url(#${grad})`} stroke={isOpal ? '#ffffff88' : palette?.ring} strokeWidth="1" strokeLinejoin="round" />
        <circle cx="16" cy="16" r="8.2" fill={isOpal ? '#0b1020' : palette?.ring} opacity={isOpal ? 0.85 : 0.35} />
        <path
          d="M12.2 22V10.2h8.2v2.4h-5.4v2.5h4.6v2.3H15v4.6z"
          fill={isOpal ? '#ffffff' : palette?.letter}
        />
        {isOpal && (
          <>
            <circle cx="26" cy="5.5" r="1.4" fill="#fff">
              <animate attributeName="opacity" values="1;0.2;1" dur="2.4s" repeatCount="indefinite" />
            </circle>
            <circle cx="5.5" cy="26" r="1" fill="#fff">
              <animate attributeName="opacity" values="0.2;1;0.2" dur="3s" repeatCount="indefinite" />
            </circle>
          </>
        )}
      </svg>
    )
  }

  switch (id) {
    case 'owner':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="45%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <circle cx="16" cy="16" r="14.2" fill="#1a1203" stroke={`url(#${grad})`} strokeWidth="1.4" />
          <path
            d="M7.6 21.6 6.2 11.2l5.2 3.6L16 7.4l4.6 7.4 5.2-3.6-1.4 10.4z"
            fill={`url(#${grad})`}
            stroke="#78350f"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <rect x="7.6" y="21.6" width="16.8" height="3.4" rx="1.2" fill="#92400e" stroke="#451a03" strokeWidth=".8" />
          <circle cx="6.2" cy="10.2" r="1.4" fill="#fef3c7" />
          <circle cx="16" cy="6.2" r="1.4" fill="#fef3c7" />
          <circle cx="25.8" cy="10.2" r="1.4" fill="#fef3c7" />
        </svg>
      )
    case 'trusted_seller':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6ee7b7" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>
          <path
            d="M16 2.5 26 6v8.1c0 6.3-3.8 11.5-10 15.4-6.2-3.9-10-9.1-10-15.4V6z"
            fill={`url(#${grad})`}
            stroke="#064e3b"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="m10.8 15.8 3.5 3.5 7-7.4"
            fill="none"
            stroke="#ecfdf5"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'trial':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e9d5ff" />
              <stop offset="55%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#6d28d9" />
            </linearGradient>
          </defs>
          <circle cx="16" cy="16" r="14" fill="#160b28" stroke={`url(#${grad})`} strokeWidth="1.4" />
          <path
            d="M10.4 7.6h11.2M10.4 24.4h11.2M11.8 8.6c0 4.2 2.5 5.6 4.2 7.4 1.7-1.8 4.2-3.2 4.2-7.4M11.8 23.4c0-4.2 2.5-5.6 4.2-7.4 1.7 1.8 4.2 3.2 4.2 7.4"
            fill="none"
            stroke="#f3e8ff"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M13.8 21.7c.8-1.9 2-2.9 2.2-3.1.2.2 1.4 1.2 2.2 3.1z" fill="#c084fc" />
        </svg>
      )
    case 'og':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
          </defs>
          <path d="M16 2 28 9v14L16 30 4 23V9z" fill={`url(#${grad})`} stroke="#713f12" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M16 5.4 25.2 10.6v10.8L16 26.6 6.8 21.4V10.6z" fill="none" stroke="#fffbeb" strokeOpacity=".7" strokeWidth=".8" />
          <text x="16" y="20.4" textAnchor="middle" fontSize="11.5" fontWeight="800" fontFamily="system-ui, sans-serif" fill="#422006">
            OG
          </text>
        </svg>
      )
    case 'short':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#5eead4" />
              <stop offset="100%" stopColor="#0f766e" />
            </linearGradient>
          </defs>
          <rect x="2.5" y="8.5" width="27" height="15" rx="7.5" fill={`url(#${grad})`} stroke="#134e4a" strokeWidth="1.2" />
          <circle cx="8.2" cy="16" r="1.6" fill="#042f2e" />
          <text x="20" y="20.6" textAnchor="middle" fontSize="10.5" fontWeight="800" fontFamily="system-ui, sans-serif" fill="#042f2e">
            ≤3
          </text>
        </svg>
      )
    case 'millionaire':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#a5f3fc" />
              <stop offset="55%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#4f46e5" />
            </linearGradient>
          </defs>
          <path d="M9 5h14l6 8-13 15L3 13z" fill={`url(#${grad})`} stroke="#1e1b4b" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M3 13h26M12 5l-3 8 7 15M20 5l3 8-7 15" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth=".9" strokeLinejoin="round" />
          <path d="M26 2v4M24 4h4" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )
    case 'gambler':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fca5a5" />
              <stop offset="100%" stopColor="#b91c1c" />
            </linearGradient>
          </defs>
          <g transform="rotate(-12 16 16)">
            <rect x="5" y="5" width="22" height="22" rx="5" fill={`url(#${grad})`} stroke="#450a0a" strokeWidth="1.2" />
            <circle cx="11" cy="11" r="2" fill="#fff" />
            <circle cx="21" cy="11" r="2" fill="#fff" />
            <circle cx="16" cy="16" r="2" fill="#fff" />
            <circle cx="11" cy="21" r="2" fill="#fff" />
            <circle cx="21" cy="21" r="2" fill="#fff" />
          </g>
          <path d="M27 3l.9 2.1L30 6l-2.1.9L27 9l-.9-2.1L24 6l2.1-.9z" fill="#fde047" />
        </svg>
      )
    case 'veteran':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fdba74" />
              <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>
          </defs>
          <path d="M10 18 7 30l4.5-2.6L16 30l-2-11zM22 18l3 12-4.5-2.6L16 30l2-11z" fill="#7c2d12" stroke="#431407" strokeWidth=".8" strokeLinejoin="round" />
          <circle cx="16" cy="13" r="10.5" fill={`url(#${grad})`} stroke="#431407" strokeWidth="1.2" />
          <circle cx="16" cy="13" r="8" fill="none" stroke="#ffedd5" strokeOpacity=".7" strokeWidth=".9" strokeDasharray="1.6 1.4" />
          <text x="16" y="17" textAnchor="middle" fontSize="10.5" fontWeight="800" fontFamily="system-ui, sans-serif" fill="#431407">
            14
          </text>
        </svg>
      )
    case 'collector':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#c4b5fd" />
              <stop offset="100%" stopColor="#6d28d9" />
            </linearGradient>
          </defs>
          <rect x="3" y="9" width="17" height="21" rx="3" transform="rotate(-14 11.5 19.5)" fill="#4c1d95" stroke="#2e1065" strokeWidth="1" />
          <rect x="8" y="6" width="17" height="21" rx="3" transform="rotate(-2 16.5 16.5)" fill="#7c3aed" stroke="#2e1065" strokeWidth="1" />
          <rect x="12" y="4" width="17" height="21" rx="3" transform="rotate(10 20.5 14.5)" fill={`url(#${grad})`} stroke="#2e1065" strokeWidth="1.2" />
          <polygon points={starPoints(20.5, 14.5, 5.2, 2.3, 5)} fill="#fef08a" stroke="#713f12" strokeWidth=".6" transform="rotate(10 20.5 14.5)" />
        </svg>
      )
    case 'bughunter':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>
          </defs>
          <circle cx="16" cy="16" r="14" fill="#052e16" stroke="#4ade80" strokeWidth="1.2" />
          <path d="M16 1v5M16 26v5M1 16h5M26 16h5" stroke="#4ade80" strokeWidth="1.4" strokeLinecap="round" />
          <ellipse cx="16" cy="18" rx="5.2" ry="6.6" fill={`url(#${grad})`} stroke="#052e16" strokeWidth=".8" />
          <circle cx="16" cy="10.6" r="2.7" fill="#22c55e" stroke="#052e16" strokeWidth=".8" />
          <path d="M16 12v13M13.2 8.4 11.4 6M18.8 8.4 20.6 6M10.9 15 7 13.6M21.1 15 25 13.6M11 19.6 7 21M21 19.6 25 21M12 23.4 9.2 26.4M20 23.4 22.8 26.4" stroke="#bbf7d0" strokeWidth="1" strokeLinecap="round" fill="none" />
        </svg>
      )
    case 'dev':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#a855f7" />
            </linearGradient>
          </defs>
          <rect x="2" y="5" width="28" height="22" rx="4.5" fill="#0b0b1a" stroke={`url(#${grad})`} strokeWidth="1.6" />
          <circle cx="6.4" cy="9" r="1" fill="#f87171" />
          <circle cx="9.6" cy="9" r="1" fill="#fbbf24" />
          <circle cx="12.8" cy="9" r="1" fill="#4ade80" />
          <text x="16" y="23" textAnchor="middle" fontSize="10.5" fontWeight="800" fontFamily="ui-monospace, monospace" fill="#c4b5fd">
            {'</>'}
          </text>
        </svg>
      )
    case 'vip':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#db2777" />
            </linearGradient>
          </defs>
          <path d="M3.5 23 5.5 9l7 6.5L16 5l3.5 10.5L26.5 9l2 14z" fill={`url(#${grad})`} stroke="#78350f" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="3.5" y="23" width="25" height="4.5" rx="1.6" fill="#92400e" stroke="#451a03" strokeWidth="1" />
          <circle cx="5.5" cy="8" r="1.6" fill="#fef3c7" />
          <circle cx="16" cy="4.4" r="1.6" fill="#fef3c7" />
          <circle cx="26.5" cy="8" r="1.6" fill="#fef3c7" />
        </svg>
      )
    case 'verified':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
          </defs>
          <polygon points={SEAL_POINTS} fill={`url(#${grad})`} stroke="#1e3a8a" strokeWidth="1" strokeLinejoin="round" />
          <path d="m10.2 16.4 4 4 7.8-8.4" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    default:
      return null
  }
}
