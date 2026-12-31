import { AGING_ANTREAN, type TingkatAging } from '@/app/data/demoDashboard'

/** Funnel aging antrean implementasi (0–3 / 3–6 / > 6 bulan) — batas eskalasi BR-406. */
export default function AgingFunnel({ data = AGING_ANTREAN }: { data?: TingkatAging[] }) {
  const maks = Math.max(1, ...data.map((t) => t.jumlah))
  const total = data.reduce((acc, t) => acc + t.jumlah, 0)
  return (
    <div className="space-y-3">
      {data.map((t, i) => (
        <div
          key={t.label}
          className="pa-funnel-tier flex items-center gap-3"
          style={{ animationDelay: `${i * 90}ms` }}
        >
          <span className="w-24 shrink-0 text-xs font-medium text-slate-500">{t.label}</span>
          <div className="h-9 min-w-0 flex-1 overflow-hidden rounded-xl bg-slate-100">
            <div
              className="pa-bar-animate flex h-full items-center justify-end rounded-xl px-3 text-xs font-bold text-white"
              style={{ width: `${Math.max(12, (t.jumlah / maks) * 100)}%`, backgroundColor: t.warna }}
            >
              {t.jumlah}
            </div>
          </div>
          <span className="w-10 shrink-0 text-right text-xs tabular-nums text-slate-400">
            {total > 0 ? Math.round((t.jumlah / total) * 100) : 0}%
          </span>
        </div>
      ))}
      <p className="pt-1 text-[11px] text-slate-500">
        Total antrean <strong className="tabular-nums text-[#1A284F]">{total}</strong> proyek — antrean &gt; 6
        bulan memicu eskalasi Komite (BR-406).
      </p>
    </div>
  )
}
