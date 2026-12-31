import type { PresentasiRingkas } from '@/app/api/charter'
import { KELAS_KEPUTUSAN, KELAS_STATUS_SKOR, LABEL_STATUS_SKOR } from '@/app/pages/charter/konstanta'
import { tanggalPendek } from '@/app/pages/implementasi/konstanta'

/** Daftar presentasi charter ke-1..n (BR-405) — keputusan terbaru berlaku. */
export default function DaftarPresentasi({ presentasi }: { presentasi: PresentasiRingkas[] }) {
  if (presentasi.length === 0) {
    return <p className="text-[11px] text-slate-400">Belum ada presentasi tercatat.</p>
  }
  return (
    <ol className="space-y-1.5">
      {presentasi.map((p) => (
        <li key={p.presentasi_ke} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[#1A284F]">
              Presentasi ke-{p.presentasi_ke}
              {p.tanggal_presentasi ? ` · ${tanggalPendek(p.tanggal_presentasi)}` : ''}
            </span>
            <span className="flex flex-wrap items-center gap-1">
              <span className="rounded-full bg-[#F4F6FC] px-2 py-0.5 font-bold tabular-nums text-slate-700">
                {p.total_skor ?? '—'}
              </span>
              {p.status_skor && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${KELAS_STATUS_SKOR[p.status_skor] ?? 'bg-slate-100 text-slate-600'}`}
                >
                  {LABEL_STATUS_SKOR[p.status_skor] ?? p.status_skor}
                </span>
              )}
              {p.keputusan && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${KELAS_KEPUTUSAN[p.keputusan] ?? 'bg-slate-100 text-slate-600'}`}
                >
                  {p.keputusan}
                </span>
              )}
            </span>
          </div>
          {p.catatan && <p className="mt-0.5 text-slate-600">{p.catatan}</p>}
          {p.diputuskan_oleh && (
            <p className="mt-0.5 text-[10px] text-slate-400">
              oleh {p.diputuskan_oleh}
              {p.diputuskan_pada ? ` · ${tanggalPendek(p.diputuskan_pada)}` : ''}
            </p>
          )}
        </li>
      ))}
    </ol>
  )
}
