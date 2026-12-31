import type { BarisRekap } from '@/app/api/rekap'
import DualScrollTableContainer from '@/app/components/ui/DualScrollTableContainer'
import { KELAS_STATUS_INTERNAL, angka } from '@/app/pages/rekap/konstanta'

const KOLOM = [
  '#',
  'NIK',
  'NAMA',
  'UNIT USAHA',
  'DIVISI',
  'DEPARTEMEN',
  'PERAN',
  'KODE',
  'NILAI',
  'BOBOT',
  'TARGET',
  'SCORE',
  'TOTAL',
  'STATUS (internal)',
  'DATA PENDUKUNG',
]

/** Pratinjau baris rekap internal 19 kolom (Lampiran B.1) — header beku, scrollbar ganda. */
export default function RekapBarisTable({ baris }: { baris: BarisRekap[] }) {
  return (
    <DualScrollTableContainer freezeHeader>
      <table className="w-full min-w-[1360px] border-collapse text-left text-xs">
        <thead className="bg-[#1A284F] text-[10px] font-bold uppercase tracking-wide text-white">
          <tr>
            {KOLOM.map((k) => (
              <th key={k} className="whitespace-nowrap px-3 py-2.5">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {baris.map((b, i) => (
            <tr key={b.id} className={i % 2 ? 'bg-[#F4F6FC]/60' : 'bg-white'}>
              <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-slate-400">{b.urutan}</td>
              <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11px] font-semibold text-[#1A284F]">{b.nik}</td>
              <td className="whitespace-nowrap px-3 py-1.5 text-slate-700">{b.nama_lengkap}</td>
              <td className="whitespace-nowrap px-3 py-1.5 text-slate-600">{b.unit_usaha}</td>
              <td className="whitespace-nowrap px-3 py-1.5 text-slate-600">{b.divisi}</td>
              <td className="whitespace-nowrap px-3 py-1.5 text-slate-600">{b.departemen}</td>
              <td className="whitespace-nowrap px-3 py-1.5 font-semibold text-slate-700">{b.peran}</td>
              <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11px] text-slate-700">{b.kode_kpi}</td>
              <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-slate-700">
                {b.nilai === null ? '—' : angka(b.nilai, 2)}
              </td>
              <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-slate-600">{angka(b.bobot, 4)}</td>
              <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-slate-600">{angka(b.target, 2)}</td>
              <td className="whitespace-nowrap px-3 py-1.5 tabular-nums font-semibold text-slate-700">{angka(b.score, 4)}</td>
              <td className="whitespace-nowrap px-3 py-1.5 tabular-nums font-semibold text-[#1A284F]">{angka(b.total_nilai, 4)}</td>
              <td className="whitespace-nowrap px-3 py-1.5">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${KELAS_STATUS_INTERNAL[b.status_internal] ?? 'bg-slate-100 text-slate-600'}`}
                >
                  {b.status_internal}
                </span>
              </td>
              <td className="max-w-[320px] truncate px-3 py-1.5 text-[11px] text-slate-500" title={b.data_pendukung ?? ''}>
                {b.data_pendukung ?? '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </DualScrollTableContainer>
  )
}
