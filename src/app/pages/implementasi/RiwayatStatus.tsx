import type { RiwayatStatus as BarisRiwayat } from '@/app/api/implementasi'
import { LABEL_STATUS, tanggalPendek } from '@/app/pages/implementasi/konstanta'

/** Riwayat perubahan status (append-only, BR-318) + Lesson Learned tersimpan. */
export default function RiwayatStatus({
  riwayat,
  lessonsLearned,
}: {
  riwayat: BarisRiwayat[]
  lessonsLearned: {
    penyebab: string
    uraian_kejadian: string
    pelajaran: string
    rekomendasi: string
    link_dokumen: string | null
  } | null
}) {
  return (
    <div className="space-y-2">
      {riwayat.length === 0 ? (
        <p className="text-[11px] text-slate-400">Belum ada riwayat perubahan status.</p>
      ) : (
        <ol className="space-y-1.5">
          {riwayat.map((r) => (
            <li key={r.id} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#1A284F]">
                  {r.dari ? `${LABEL_STATUS[r.dari] ?? r.dari} → ` : '→ '}
                  {LABEL_STATUS[r.ke] ?? r.ke}
                </span>
                <span className="tabular-nums text-slate-400">{tanggalPendek(r.tanggal)}</span>
              </div>
              {r.catatan && <p className="mt-0.5 text-slate-600">{r.catatan}</p>}
              <p className="mt-0.5 text-[10px] text-slate-400">
                oleh {r.oleh_nama ?? 'SISTEM'}
                {r.kendala ? ` · kendala ${r.kendala}` : ''}
              </p>
            </li>
          ))}
        </ol>
      )}

      {lessonsLearned && (
        <div className="rounded-xl border border-[#F2DCD2] bg-[#FBECE5]/50 p-3 text-[11px] text-[#8A3B22]">
          <p className="font-semibold">Lesson Learned · penyebab {lessonsLearned.penyebab}</p>
          <p className="mt-1">
            <strong>Kejadian:</strong> {lessonsLearned.uraian_kejadian}
          </p>
          <p>
            <strong>Pelajaran:</strong> {lessonsLearned.pelajaran}
          </p>
          <p>
            <strong>Rekomendasi:</strong> {lessonsLearned.rekomendasi}
          </p>
          {lessonsLearned.link_dokumen && (
            <p className="mt-1 break-all text-[10px]">Dokumen: {lessonsLearned.link_dokumen}</p>
          )}
        </div>
      )}
    </div>
  )
}
