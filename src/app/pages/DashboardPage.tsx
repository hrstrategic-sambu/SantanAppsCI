import type { ReactNode } from 'react'
import { Activity, Award, FileSpreadsheet, Lightbulb, Target, Users } from 'lucide-react'
import { useLang } from '@/app/context/LangContext'
import { cn } from '@/app/utils/cn'

interface Tone {
  gradient: string
  border: string
  accent: string
}

/**
 * Tone kartu SANTAN — diturunkan dari AnalyticsStatCard PA, TANPA tone ungu/pink.
 */
const TONE: Record<string, Tone> = {
  navy: { gradient: 'from-[#EAEFF9] via-[#F6F8FD] to-white', border: 'border-[#DCE3F2]', accent: '#1E3A6E' },
  emerald: { gradient: 'from-[#E6F4EE] via-[#F4FAF7] to-white', border: 'border-[#D3EBE1]', accent: '#2D6A5B' },
  terracotta: { gradient: 'from-[#FBECE5] via-[#FDF7F4] to-white', border: 'border-[#F2DCD2]', accent: '#A85D43' },
  slate: { gradient: 'from-[#ECEFF8] via-[#F7F8FC] to-white', border: 'border-[#DDE2F0]', accent: '#142546' },
  teal: { gradient: 'from-[#E4F4F6] via-[#F3FAFB] to-white', border: 'border-[#CDE6EA]', accent: '#1B6B7A' },
  amber: { gradient: 'from-[#FDF3E6] via-[#FEFAF4] to-white', border: 'border-[#F5DFC3]', accent: '#C07A28' },
}

function KartuStat({
  judul,
  nilai,
  sub,
  tone,
  index,
  ikon,
}: {
  judul: string
  nilai: string
  sub: string
  tone: keyof typeof TONE
  index: number
  ikon: ReactNode
}) {
  const t = TONE[tone]
  return (
    <div
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
      className={cn(
        'pa-card-motion group relative flex min-h-[126px] flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br p-4 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg',
        t.gradient,
        t.border,
      )}
    >
      <div
        className="pointer-events-none absolute -bottom-6 -right-5 h-24 w-24 rounded-full transition-transform duration-500 ease-out group-hover:scale-125"
        style={{ backgroundColor: `${t.accent}0D` }}
      />
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-gray-500" title={judul}>
            {judul}
          </p>
          <p className="mt-0.5 text-2xl font-extrabold leading-tight tabular-nums text-[#111827]">{nilai}</p>
        </div>
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm transition-transform duration-300 ease-out group-hover:-rotate-3 group-hover:scale-110"
          style={{ backgroundColor: t.accent }}
        >
          {ikon}
        </div>
      </div>
      <p className="relative z-10 mt-4 truncate text-[11px] font-medium text-gray-500">{sub}</p>
    </div>
  )
}

/** Dashboard (FR-108) — kerangka kartu metrik; angka diisi setelah `/api` tersedia. */
export default function DashboardPage() {
  const { t } = useLang()

  const kartu: { judul: string; sub: string; tone: keyof typeof TONE; ikon: ReactNode }[] = [
    { judul: t('nav.ideation'), sub: 'Ide diajukan (FR-108)', tone: 'navy', ikon: <Lightbulb className="h-5 w-5" /> },
    { judul: 'Ide direkomendasikan', sub: 'NILAI ≥ 80 (BR-306)', tone: 'teal', ikon: <Target className="h-5 w-5" /> },
    { judul: 'Proyek berjalan', sub: 'Status DIJALANKAN (BR-311)', tone: 'emerald', ikon: <Activity className="h-5 w-5" /> },
    { judul: 'Proyek selesai', sub: 'Status SELESAI (BR-312)', tone: 'slate', ikon: <Award className="h-5 w-5" /> },
    { judul: 'Saving terverifikasi', sub: 'Hanya TERVERIFIKASI (BR-507)', tone: 'amber', ikon: <FileSpreadsheet className="h-5 w-5" /> },
    { judul: 'Rasio partisipasi', sub: 'Per unit/divisi/departemen', tone: 'terracotta', ikon: <Users className="h-5 w-5" /> },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#1A284F]">{t('nav.dashboard')}</h1>
        <p className="mt-1 text-sm text-slate-500">
          Ringkasan capaian Continuous Improvement — angka final akan terisi setelah server <code>/api</code>{' '}
          (rekap &amp; dashboard) aktif.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kartu.map((k, i) => (
          <KartuStat key={k.judul} judul={k.judul} nilai="—" sub={k.sub} tone={k.tone} index={i} ikon={k.ikon} />
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-[#F4F6FC] p-4 text-xs text-slate-600">
        Warna grafik SANTAN memakai 8 warna aspek <strong>QCDSMPEI</strong> (tanpa ungu &amp; pink) — lihat
        token <code>--chart-santan-1…8</code> pada <code>src/styles/theme.css</code>.
      </div>
    </div>
  )
}
