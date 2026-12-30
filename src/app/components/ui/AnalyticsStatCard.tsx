import type { ReactNode } from 'react'

/**
 * Kartu statistik SANTAN — port dari `AnalyticsStatCard` PA.
 * Perbedaan: tone ungu/pink PA dibuang, diganti `amber` & `steel` sesuai palet SANTAN.
 */
export type AnalyticsCardTone = 'navy' | 'emerald' | 'terracotta' | 'slate' | 'teal' | 'amber' | 'steel'

export interface AnalyticsToneSpec {
  gradient: string
  border: string
  accentHex: string
}

export const ANALYTICS_CARD_TONES: Record<AnalyticsCardTone, AnalyticsToneSpec> = {
  navy: {
    gradient: 'from-[#EAEFF9] via-[#F6F8FD] to-white',
    border: 'border-[#DCE3F2]',
    accentHex: '#1E3A6E',
  },
  emerald: {
    gradient: 'from-[#E6F4EE] via-[#F4FAF7] to-white',
    border: 'border-[#D3EBE1]',
    accentHex: '#2D6A5B',
  },
  terracotta: {
    gradient: 'from-[#FBECE5] via-[#FDF7F4] to-white',
    border: 'border-[#F2DCD2]',
    accentHex: '#A85D43',
  },
  slate: {
    gradient: 'from-[#ECEFF8] via-[#F7F8FC] to-white',
    border: 'border-[#DDE2F0]',
    accentHex: '#142546',
  },
  teal: {
    gradient: 'from-[#E4F4F6] via-[#F3FAFB] to-white',
    border: 'border-[#CDE6EA]',
    accentHex: '#1B6B7A',
  },
  amber: {
    gradient: 'from-[#FDF3E6] via-[#FEFAF4] to-white',
    border: 'border-[#F5DFC3]',
    accentHex: '#C07A28',
  },
  steel: {
    gradient: 'from-[#EEF2F6] via-[#F7F9FB] to-white',
    border: 'border-[#DCE3EA]',
    accentHex: '#475569',
  },
}

const SPARKLINE_PATHS = [
  'M2 20L16 14L26 17L40 9L50 12L62 5',
  'M2 18L14 15L28 11L39 14L52 7L62 4',
  'M2 19L15 12L27 15L41 8L51 10L62 5',
  'M2 17L16 16L29 10L42 12L53 6L62 4',
]

export function AnalyticsStatCard({
  title,
  value,
  subtitle,
  icon,
  tone = 'navy',
  index = 0,
  compact = false,
  className = '',
}: {
  title: string
  value: ReactNode
  subtitle?: ReactNode
  icon: ReactNode
  tone?: AnalyticsCardTone
  index?: number
  compact?: boolean
  className?: string
}) {
  const spec = ANALYTICS_CARD_TONES[tone]
  const sparkPath = SPARKLINE_PATHS[index % SPARKLINE_PATHS.length]

  return (
    <div
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
      className={`pa-card-motion group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br ${spec.gradient} ${spec.border} ${
        compact ? 'min-h-[116px] p-3.5' : 'min-h-[126px] p-4'
      } shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg ${className}`}
    >
      <div
        className="pointer-events-none absolute -bottom-6 -right-5 h-24 w-24 rounded-full transition-transform duration-500 ease-out group-hover:scale-125"
        style={{ backgroundColor: `${spec.accentHex}0D` }}
      />
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p
            className={`${
              compact ? 'line-clamp-2 text-[11px] leading-snug' : 'truncate text-xs'
            } font-medium text-gray-500`}
            title={title}
          >
            {title}
          </p>
          <p
            className={`${
              compact ? 'text-xl' : 'text-2xl'
            } mt-0.5 font-extrabold leading-tight tabular-nums text-[#111827]`}
          >
            {value}
          </p>
        </div>
        <div
          className={`${
            compact ? 'h-8 w-8 rounded-lg' : 'h-10 w-10 rounded-xl'
          } flex shrink-0 items-center justify-center text-white shadow-sm transition-transform duration-300 ease-out group-hover:-rotate-3 group-hover:scale-110`}
          style={{ backgroundColor: spec.accentHex }}
        >
          {icon}
        </div>
      </div>
      <div className={`relative z-10 flex items-end justify-between gap-2 ${compact ? 'mt-2.5' : 'mt-4'}`}>
        <p className={`${compact ? 'text-[10px]' : 'text-[11px]'} truncate font-medium text-gray-500`}>
          {subtitle}
        </p>
        <svg
          className={`${
            compact ? 'h-4 w-11' : 'h-5 w-14'
          } shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5`}
          viewBox="0 0 64 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d={sparkPath}
            stroke={spec.accentHex}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  )
}

export default AnalyticsStatCard
