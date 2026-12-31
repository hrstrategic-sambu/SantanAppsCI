import { ClipboardCheck } from 'lucide-react'
import type { BarisAntreanNilai } from '@/app/api/penilaian'
import { KELAS_STATUS, LABEL_REKOMENDASI, tanggalDDMMYYYY } from '@/app/pages/penilaian/konstanta'
import { cn } from '@/app/utils/cn'

/** Tabel daftar ide hasil Form Ideation untuk penilaian (PR-303). */
export default function AntreanNilaiTable({ baris, onPilih }: { baris: BarisAntreanNilai[]; onPilih: (ideaCode: string) => void }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1080px] border-collapse text-left text-sm">
        <thead className="bg-[#F4F6FC] text-[11px] font-bold uppercase tracking-wide text-slate-500">
          <tr>
            {['Aksi', 'No', 'ID', 'Judul Ide', 'Pengusul', 'Dikirim', 'Kategori', 'Status', 'Nilai'].map((h) => (
              <th key={h} className={cn('px-3 py-3', h === 'Nilai' && 'text-right')}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {baris.map((b, i) => {
            const p = b.ide_penilaian
            const kodeStatus = p?.status_rekomendasi ?? 'BELUM'
            return (
              <tr key={b.idea_code} className="transition-colors hover:bg-[#F8FAFD]">
                <td className="px-3 py-3">
                  <button type="button" onClick={() => onPilih(b.idea_code)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E376D] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#162a54]">
                    <ClipboardCheck className="h-3.5 w-3.5" />Nilai
                  </button>
                </td>
                <td className="px-3 py-3 text-xs tabular-nums text-slate-500">{i + 1}</td>
                <td className="whitespace-nowrap px-3 py-3 font-mono text-[11px] font-semibold text-[#1A284F]">{b.idea_code}</td>
                <td className="max-w-[320px] px-3 py-3"><p className="truncate text-sm font-semibold text-slate-800" title={b.judul}>{b.judul}</p><p className="mt-0.5 truncate text-[11px] text-slate-400">{b.departemen} · {b.unit_usaha}</p></td>
                <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-700">{b.nama_pengusul || '—'}</td>
                <td className="whitespace-nowrap px-3 py-3 text-xs tabular-nums text-slate-600">{tanggalDDMMYYYY(b.dikirim_pada)}</td>
                <td className="px-3 py-3">{b.kategori_project ? <span className="rounded-full border border-[#C9D6E8] bg-[#F2F6FB] px-2.5 py-1 text-[11px] font-bold text-[#2C456B]">{b.kategori_project}</span> : <span className="text-xs text-slate-400">—</span>}</td>
                <td className="px-3 py-3"><span className={cn('whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold', KELAS_STATUS[kodeStatus])}>{p ? LABEL_REKOMENDASI[p.status_rekomendasi] ?? p.status_rekomendasi : 'Belum Dinilai'}</span></td>
                <td className="px-3 py-3 text-right text-sm font-bold tabular-nums text-[#17294f]">{p?.hasil_tahap_1 === 'GUGUR' ? 'Gugur' : (p?.nilai ?? '—')}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
