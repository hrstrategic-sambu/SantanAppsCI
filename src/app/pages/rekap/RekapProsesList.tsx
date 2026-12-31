import { FileCheck2, Lock } from 'lucide-react'
import type { ProsesRekap } from '@/app/api/rekap'
import { KELAS_STATUS_REKAP, tanggalWaktu } from '@/app/pages/rekap/konstanta'

/** Daftar proses rekap per tahun siklus (FR-REK-003) + aksi Lihat baris & Finalisasi. */
export default function RekapProsesList({
  daftar,
  terpilihId,
  onPilih,
  onFinalkan,
  memprosesId,
}: {
  daftar: ProsesRekap[]
  terpilihId: string | null
  onPilih: (id: string) => void
  onFinalkan: (p: ProsesRekap) => void
  memprosesId: string | null
}) {
  return (
    <div className="space-y-2">
      {daftar.map((p) => (
        <div
          key={p.id}
          className={`rounded-2xl border p-3 shadow-sm transition-colors ${
            terpilihId === p.id ? 'border-[#1A284F]/40 bg-[#F4F6FC]/70' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-xs font-semibold text-[#1A284F]">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${KELAS_STATUS_REKAP[p.status] ?? 'bg-slate-100 text-slate-600'}`}
                >
                  {p.status}
                </span>
                Rekap {p.tahun_siklus}
                <span className="font-mono text-[10px] text-slate-400">{p.id.slice(0, 8)}</span>
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Dihitung {tanggalWaktu(p.dihitung_pada)} oleh {p.dihitung_oleh} ·{' '}
                <strong className="text-slate-700">{p.jumlah_karyawan}</strong> karyawan ·{' '}
                <strong className="text-slate-700">{p.jumlah_baris}</strong> baris
              </p>
              {p.difinalkan_pada && (
                <p className="text-[11px] text-[#1E5C3A]">
                  FINAL {tanggalWaktu(p.difinalkan_pada)} oleh {p.difinalkan_oleh}
                </p>
              )}
              {p.checksum && (
                <p className="mt-0.5 font-mono text-[10px] text-slate-400" title={p.checksum}>
                  checksum {p.checksum.slice(0, 16)}…
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onPilih(p.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-[#F4F6FC] hover:text-[#1A284F]"
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                {terpilihId === p.id ? 'Sedang ditampilkan' : 'Lihat baris'}
              </button>
              {p.status !== 'FINAL' && (
                <button
                  type="button"
                  onClick={() => onFinalkan(p)}
                  disabled={memprosesId === p.id}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E5C3A] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#17492E] disabled:opacity-50"
                >
                  <Lock className="h-3.5 w-3.5" />
                  {memprosesId === p.id ? 'Memproses…' : 'Finalisasi'}
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
