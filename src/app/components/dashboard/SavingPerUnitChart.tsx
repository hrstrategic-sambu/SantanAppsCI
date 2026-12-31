import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { SAVING_UNIT, type SavingUnit } from '@/app/data/demoDashboard'

/** Saving terverifikasi vs target per unit (Rp miliar) — hanya status TERVERIFIKASI (BR-507). */
export default function SavingPerUnitChart({ data = SAVING_UNIT }: { data?: SavingUnit[] }) {
  const adaTarget = data.some((d) => d.target > 0)
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
          barGap={3}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF5" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `${v} M`}
          />
          <YAxis
            type="category"
            dataKey="unit"
            width={80}
            tick={{ fontSize: 11, fill: '#334155' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }}
            cursor={{ fill: '#F4F6FC' }}
            formatter={(value) => `Rp ${Number(value).toFixed(2)} M`}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="verifikasi" name="Saving terverifikasi" fill="#248277" radius={[0, 6, 6, 0]} barSize={9} />
          {adaTarget && <Bar dataKey="target" name="Target" fill="#CBD5E1" radius={[0, 6, 6, 0]} barSize={9} />}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
