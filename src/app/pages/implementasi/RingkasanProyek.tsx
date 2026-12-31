import { labelAspek } from '@/app/data/aspek'
import type { DetailImplementasi } from '@/app/api/implementasi'
import { KELAS_AGING, LABEL_AGING, LABEL_STATUS, WARNA_KOLOM, tanggalPendek } from '@/app/pages/implementasi/konstanta'

/** Kartu ringkasan proyek pada panel detail implementasi (status, aging, panelis, penilaian, target). */
export default function RingkasanProyek({ detail }: { detail: DetailImplementasi }) {
  const ide = detail.ide
  const status = ide.status ?? ''
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-xs font-bold text-[#1A284F]">{ide.idea_code}</p>
          <h2 className="mt-0.5 text-sm font-semibold text-slate-800">{ide.judul}</h2>
          <p className="text-[11px] text-slate-500">
            {ide.departemen} · {ide.unit_usaha} · dikirim {tanggalPendek(ide.dikirim_pada)}
          </p>
        </div>
        <span
          className="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white"
          style={{ backgroundColor: WARNA_KOLOM[status] ?? '#475569' }}
        >
          {LABEL_STATUS[status] ?? status}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
        {ide.kategori_project && (
          <span className="rounded-full bg-[#EAEFF9] px-2 py-0.5 font-semibold text-[#1E3A6E]">
            {ide.kategori_project}
          </span>
        )}
        {ide.gagal && <span className="rounded-full bg-[#FBECE5] px-2 py-0.5 font-semibold text-[#8A3B22]">GAGAL</span>}
        {ide.aging && (
          <span className={`rounded-full px-2 py-0.5 font-semibold ${KELAS_AGING[ide.aging] ?? 'bg-slate-100 text-slate-600'}`}>
            {ide.umur_antrean_hari !== null ? `${ide.umur_antrean_hari} hr · ` : ''}
            {LABEL_AGING[ide.aging] ?? ide.aging}
          </span>
        )}
        {detail.persetujuan_panelis.diperlukan && (
          <span
            className={
              detail.persetujuan_panelis.disetujui
                ? 'rounded-full bg-[#E6F4EE] px-2 py-0.5 font-semibold text-[#1E5C3A]'
                : 'rounded-full bg-[#FDF3E6] px-2 py-0.5 font-semibold text-[#8A5A17]'
            }
          >
            Panelis: {detail.persetujuan_panelis.keputusan_terakhir ?? 'belum presentasi'}
          </span>
        )}
        {detail.penilaian && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
            NILAI {detail.penilaian.nilai ?? '—'} · {detail.penilaian.status_rekomendasi}
          </span>
        )}
      </div>

      {detail.target.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {detail.target.map((t) => (
            <span
              key={t.aspek}
              className="rounded-full border border-slate-200 px-2.5 py-1 text-[10px] text-slate-600"
              title={t.target}
            >
              <strong className="text-[#1A284F]">{labelAspek(t.aspek)}</strong>: {t.target}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
