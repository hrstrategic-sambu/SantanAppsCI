import { PERINGKAT_UNIT, type BarisPeringkat } from '@/app/data/demoDashboard'
import { cariUnitUsaha } from '@/app/data/unitUsaha'

const AKSEN = ['#2F5597', '#248277', '#2378A6', '#C07A28', '#C76332', '#5B8731', '#EA9942', '#475569']

/** Peringkat partisipasi CI per unit usaha (FR-108 lanjutan). */
export default function LeaderboardUnit({ data = PERINGKAT_UNIT }: { data?: BarisPeringkat[] }) {
  if (data.length === 0) {
    return <p className="text-[11px] text-slate-500">Belum ada ide atau poin pada tahun siklus ini.</p>
  }
  return (
    <ol className="space-y-2.5">
      {data.map((b, i) => {
        const unit = cariUnitUsaha(b.unit)
        const warna = AKSEN[i % AKSEN.length]
        return (
          <li key={b.unit} className="flex items-center gap-3">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white"
              style={{ backgroundColor: warna }}
            >
              {i + 1}
            </span>
            {unit?.logo ? (
              <img src={unit.logo} alt={unit.kode} className="hidden h-6 w-6 shrink-0 object-contain sm:block" />
            ) : null}
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-xs font-semibold text-[#1A284F]">{b.unit}</span>
                <span className="shrink-0 text-[11px] tabular-nums text-slate-500">
                  {b.ide} ide · {b.poin.toLocaleString('id-ID')} poin
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="pa-bar-animate h-full rounded-full"
                  style={{
                    width: `${b.partisipasi}%`,
                    backgroundColor: warna,
                    animationDelay: `${i * 70}ms`,
                  }}
                />
              </div>
            </div>
            <span className="w-9 shrink-0 text-right text-xs font-bold tabular-nums text-slate-700">
              {b.partisipasi}%
            </span>
          </li>
        )
      })}
    </ol>
  )
}
