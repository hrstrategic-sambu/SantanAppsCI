export interface BarisStatus {
  idea_code: string
  tahun_siklus: number
  judul: string
  tahap: string
  status_tindak_lanjut: string | null
  rekomendasi: string | null
  nilai: number | null
  kategori_project: string | null
  gagal: boolean
  dikirim_pada: string
  diperbarui_pada: string
}

const WARNA_TAHAP: Record<string, string> = {
  DIAJUKAN: '#475569',
  DINILAI: '#2378A6',
  GUGUR: '#B84A4A',
  ANTREAN: '#C07A28',
  PERSIAPAN_PERSETUJUAN: '#2F5597',
  DIJALANKAN: '#248277',
  SELESAI: '#2E8555',
  DITUNDA: '#EA9942',
  DITUTUP: '#475569',
}

const LABEL_TAHAP: Record<string, string> = {
  PERSIAPAN_PERSETUJUAN: 'PERSIAPAN & PERSETUJUAN',
}

function tanggal(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}

/** Kartu hasil pencarian status ide (tanpa data pribadi — BR-302, BR-104). */
export default function KartuStatus({ baris }: { baris: BarisStatus }) {
  return (
    <div className="pa-card-motion rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-bold text-[#1A284F]">{baris.idea_code}</span>
        <span
          className="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white"
          style={{ backgroundColor: WARNA_TAHAP[baris.tahap] ?? '#475569' }}
        >
          {LABEL_TAHAP[baris.tahap] ?? baris.tahap}
        </span>
      </div>
      <p className="mt-1 text-sm font-semibold text-slate-800">{baris.judul}</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-slate-500 sm:grid-cols-3">
        <div>
          <dt>Rekomendasi</dt>
          <dd className="font-semibold text-slate-700">{baris.rekomendasi ?? '—'}</dd>
        </div>
        <div>
          <dt>Nilai</dt>
          <dd className="font-semibold tabular-nums text-slate-700">{baris.nilai ?? '—'}</dd>
        </div>
        <div>
          <dt>Kategori proyek</dt>
          <dd className="font-semibold text-slate-700">{baris.kategori_project ?? '—'}</dd>
        </div>
        <div>
          <dt>Dikirim</dt>
          <dd className="font-semibold text-slate-700">{tanggal(baris.dikirim_pada)}</dd>
        </div>
        <div>
          <dt>Diperbarui</dt>
          <dd className="font-semibold text-slate-700">{tanggal(baris.diperbarui_pada)}</dd>
        </div>
        <div>
          <dt>Tahun siklus</dt>
          <dd className="font-semibold text-slate-700">{baris.tahun_siklus}</dd>
        </div>
      </dl>
    </div>
  )
}
