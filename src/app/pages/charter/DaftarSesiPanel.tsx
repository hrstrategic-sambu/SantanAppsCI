import { ClipboardList, Eye } from 'lucide-react'
import { ideDariSesi, type SesiRingkas } from '@/app/api/sesi'
import {
  KELAS_STATUS_SESI,
  labelJenisSesi,
  labelStatusSesi,
  tanggalPendek,
} from '@/app/pages/charter/sesiKonstanta'

/** Daftar kartu sesi penilaian; klik "Lihat" membuka panel detail sesi. */
export default function DaftarSesiPanel({
  daftar,
  terpilihId,
  onPilih,
}: {
  daftar: SesiRingkas[]
  terpilihId: string | null
  onPilih: (id: string) => void
}) {
  return (
    <div className="space-y-2">
      {daftar.map((s) => {
        const ide = ideDariSesi(s.ide)
        const jumlahPanelis = s.sesi_panelis?.[0]?.count ?? null
        return (
          <div
            key={s.id}
            className={`rounded-2xl border p-3 shadow-sm transition-colors ${
              terpilihId === s.id ? 'border-[#1A284F]/40 bg-[#F4F6FC]/70' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1A284F]">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${KELAS_STATUS_SESI[s.status] ?? 'bg-slate-100 text-slate-600'}`}>
                    {labelStatusSesi(s.status)}
                  </span>
                  <span className="rounded-full bg-[#EAEFF9] px-2 py-0.5 text-[10px] font-semibold text-[#1E3A6E]">
                    {labelJenisSesi(s.jenis)}
                  </span>
                  <span className="font-mono">{ide?.idea_code ?? '—'}</span>
                </p>
                <p className="mt-0.5 truncate text-[11px] text-slate-600">{ide?.judul ?? 'Ide tidak ditemukan'}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {tanggalPendek(s.tanggal)}
                  {s.jam ? ` · ${String(s.jam).slice(0, 5)}` : ''}
                  {s.lokasi ? ` · ${s.lokasi}` : ''}
                  {jumlahPanelis !== null ? ` · ${jumlahPanelis} panelis` : ''}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-slate-400" title={s.token}>
                  token {s.token.slice(0, 6)}…
                </p>
              </div>
              <button
                type="button"
                onClick={() => onPilih(s.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-[#F4F6FC] hover:text-[#1A284F]"
              >
                {terpilihId === s.id ? <ClipboardList className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {terpilihId === s.id ? 'Sedang ditampilkan' : 'Lihat'}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
