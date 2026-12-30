import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { STATUS_PROYEK } from '@/app/data/demoDashboard'

const TOTAL = STATUS_PROYEK.reduce((acc, s) => acc + s.nilai, 0)

/** Donut status proyek implementasi (BR-311/BR-312). */
export default function StatusProyekDonut() {
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative h-56 w-56 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={STATUS_PROYEK}
              dataKey="nilai"
              nameKey="nama"
              innerRadius="58%"
              outerRadius="84%"
              paddingAngle={2}
              stroke="#ffffff"
              strokeWidth={2}
            >
              {STATUS_PROYEK.map((s) => (
                <Cell key={s.nama} fill={s.warna} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                border: '1px solid #E2E8F0',
                fontSize: 12,
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold tabular-nums text-[#111827]">{TOTAL}</span>
          <span className="text-[11px] text-slate-500">proyek</span>
        </div>
      </div>

      <ul className="w-full space-y-2">
        {STATUS_PROYEK.map((s) => (
          <li key={s.nama} className="flex items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: s.warna }} />
            <span className="min-w-0 flex-1 truncate text-slate-600">{s.nama}</span>
            <span className="font-bold tabular-nums text-[#1A284F]">{s.nilai}</span>
            <span className="w-10 text-right tabular-nums text-slate-400">
              {Math.round((s.nilai / TOTAL) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
