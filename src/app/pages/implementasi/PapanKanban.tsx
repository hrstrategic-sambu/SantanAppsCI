import type { BarisPapan } from '@/app/api/implementasi'
import {
  KELAS_AGING,
  LABEL_AGING,
  LABEL_STATUS,
  tanggalPendek,
  URUTAN_STATUS,
  WARNA_KOLOM,
} from '@/app/pages/implementasi/konstanta'

/** Papan Kanban 6 kolom (FR-IMP-001) — kartu dapat diklik untuk membuka panel detail. */
export default function PapanKanban({
  baris,
  onPilih,
}: {
  baris: BarisPapan[]
  onPilih: (ideaCode: string) => void
}) {
  return (
    <div className="pa-dual-scroll-bottom overflow-x-auto rounded-2xl border border-slate-200 bg-[#F4F6FC]/60 p-3">
      <div className="grid min-w-[1240px] grid-cols-6 gap-3">
        {URUTAN_STATUS.map((status) => {
          const kartu = baris.filter((b) => b.status === status)
          return (
            <section key={status} aria-label={LABEL_STATUS[status]} className="flex flex-col gap-2">
              <header className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 shadow-sm">
                <span className="flex items-center gap-2 text-[11px] font-bold text-[#1A284F]">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: WARNA_KOLOM[status] }} />
                  {LABEL_STATUS[status]}
                </span>
                <span className="rounded-full bg-[#F4F6FC] px-2 py-0.5 text-[10px] font-bold tabular-nums text-slate-600">
                  {kartu.length}
                </span>
              </header>

              <div className="flex flex-col gap-2">
                {kartu.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-[10px] text-slate-400">
                    Kosong
                  </p>
                ) : (
                  kartu.map((b) => (
                    <button
                      key={b.idea_code}
                      type="button"
                      onClick={() => onPilih(b.idea_code)}
                      className="pa-card-motion rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#1A284F]/30 hover:shadow-md"
                    >
                      <span className="font-mono text-[10px] font-bold text-[#1A284F]">{b.idea_code}</span>
                      <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-slate-800">{b.judul}</p>
                      <p className="mt-1 truncate text-[10px] text-slate-500">
                        {b.departemen} · {b.unit_usaha}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        {b.kategori_project && (
                          <span className="rounded-full bg-[#EAEFF9] px-2 py-0.5 text-[10px] font-semibold text-[#1E3A6E]">
                            {b.kategori_project}
                          </span>
                        )}
                        {b.gagal && (
                          <span className="rounded-full bg-[#FBECE5] px-2 py-0.5 text-[10px] font-semibold text-[#8A3B22]">
                            GAGAL
                          </span>
                        )}
                        {b.aging && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${KELAS_AGING[b.aging] ?? 'bg-slate-100 text-slate-600'}`}
                            title={b.umur_antrean_hari !== null ? `${b.umur_antrean_hari} hari di antrean` : undefined}
                          >
                            {b.umur_antrean_hari !== null ? `${b.umur_antrean_hari} hr · ` : ''}
                            {LABEL_AGING[b.aging] ?? b.aging}
                          </span>
                        )}
                      </div>

                      {b.antrean_sejak && status === 'ANTRIAN' && (
                        <p className="mt-1.5 text-[10px] text-slate-400">
                          Masuk antrean {tanggalPendek(b.antrean_sejak)}
                        </p>
                      )}
                    </button>
                  ))
                )}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
