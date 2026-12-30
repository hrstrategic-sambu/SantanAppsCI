import { Download, History, Search } from 'lucide-react'
import { useLang } from '@/app/context/LangContext'

const KOLOM = ['Waktu', 'Pelaku', 'Modul', 'Entitas', 'Aksi', 'Sebelum → Sesudah', 'Alasan']

/**
 * Audit Trail (FR-104, FR-AUDIT-003) — tabel read-only append-only.
 * Data diisi dari `GET /api/audit` (server); kerangka UI disiapkan lebih dulu.
 */
export default function AuditTrailPage() {
  const { t } = useLang()

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
            <History className="h-5 w-5" />
            {t('audit.judul')}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">{t('audit.sub')}</p>
        </div>
        <span className="rounded-full border border-[#BBE0CE] bg-[#E6F4EE] px-3 py-1 text-[11px] font-semibold text-[#1E5C3A]">
          append-only · BR-803
        </span>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Cari entitas / IDEA CODE / pelaku…"
            className="w-full rounded-xl border border-slate-200 bg-[#f3f3f5] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1A284F] focus:bg-white"
          />
        </div>
        <select
          aria-label="Modul"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#1A284F]"
        >
          <option>Semua modul</option>
          <option>MASTER_KARYAWAN</option>
          <option>MASTER_KPI</option>
          <option>PENILAIAN_IDEATION</option>
          <option>POIN</option>
          <option>EKSPOR</option>
        </select>
        <select
          aria-label="Aksi"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#1A284F]"
        >
          <option>Semua aksi</option>
          <option>BUAT</option>
          <option>UBAH</option>
          <option>NILAI</option>
          <option>EKSPOR</option>
          <option>KIRIM</option>
        </select>
        <button
          type="button"
          disabled
          title="Ekspor CSV (Komite/Administrator — BR-105)"
          className="flex cursor-not-allowed items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-400"
        >
          <Download className="h-4 w-4" />
          Ekspor CSV
        </button>
      </div>

      {/* Tabel */}
      <div className="overflow-hidden rounded-2xl border border-slate-200">
        <div className="pa-dual-scroll-bottom overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left text-sm">
            <thead className="bg-[#F4F6FC] text-[11px] font-bold uppercase tracking-wide text-slate-500">
              <tr>
                {KOLOM.map((k) => (
                  <th key={k} className="whitespace-nowrap px-3 py-2.5">
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={KOLOM.length} className="px-3 py-10 text-center text-sm text-slate-500">
                  Belum ada data audit. Tabel akan terisi dari <code>GET /api/audit</code> setelah server aktif
                  (FR-AUDIT-003).
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
