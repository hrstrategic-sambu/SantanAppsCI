import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { IDE_PER_BULAN, type SeriBulanan } from '@/app/data/demoDashboard'

const GAYA_TOOLTIP = {
  borderRadius: 12,
  border: '1px solid #E2E8F0',
  fontSize: 12,
  boxShadow: '0 8px 24px -12px rgba(26,40,79,0.25)',
}

/** Ide masuk vs dinilai PIC vs rekomendasi (≥ 80) per bulan — seri QCDSMPEI warna 1–3. */
export default function IdeVsNilaiChart({ data = IDE_PER_BULAN }: { data?: SeriBulanan[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF5" vertical={false} />
          <XAxis dataKey="bulan" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={GAYA_TOOLTIP} cursor={{ fill: '#F4F6FC' }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="masuk" name="Ide masuk" fill="#2F5597" radius={[6, 6, 0, 0]} barSize={16} />
          <Bar dataKey="dinilai" name="Dinilai PIC" fill="#2378A6" radius={[6, 6, 0, 0]} barSize={16} />
          <Line
            type="monotone"
            dataKey="rekomendasi"
            name="Rekomendasi (≥ 80)"
            stroke="#248277"
            strokeWidth={2.5}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
