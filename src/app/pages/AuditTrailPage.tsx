import { useEffect, useMemo, useState } from 'react'
import { History, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import { useLang } from '@/app/context/LangContext'
import { bacaSesi } from '@/app/auth/session'
import DualScrollTableContainer from '@/app/components/ui/DualScrollTableContainer'
import EmptyState from '@/app/components/ui/EmptyState'
import TablePaginationBar from '@/app/components/ui/TablePaginationBar'
import AuditFilterBar, { type NilaiFilterAudit } from '@/app/pages/audit/AuditFilterBar'
import { BARIS_AUDIT } from '@/app/data/demoAudit'
import { eksporAuditCsv } from '@/app/utils/eksporCsv'

const KOLOM = ['Waktu', 'Pelaku', 'Modul', 'Entitas', 'Aksi', 'Sebelum → Sesudah', 'Alasan']

const FILTER_AWAL: NilaiFilterAudit = { cari: '', modul: '', aksi: '', dari: '', sampai: '' }

/**
 * Audit Trail (FR-104, FR-AUDIT-003): tabel read-only append-only + filter + paginasi +
 * ekspor CSV (hanya Komite/Administrator, BR-105). Data masih DATA DUMMY (`demoAudit.ts`).
 */
export default function AuditTrailPage() {
  const { t } = useLang()
  const sesi = bacaSesi()
  const bolehEkspor = Boolean(sesi?.peran.some((p) => p === 'KOMITE' || p === 'ADMINISTRATOR'))

  const [filter, setFilter] = useState<NilaiFilterAudit>(FILTER_AWAL)
  const [halaman, setHalaman] = useState(1)
  const [ukuran, setUkuran] = useState(25)

  useEffect(() => {
    setHalaman(1)
  }, [filter, ukuran])

  const tersaring = useMemo(() => {
    const kata = filter.cari.trim().toLowerCase()
    return BARIS_AUDIT.filter((b) => {
      if (filter.modul && b.modul !== filter.modul) return false
      if (filter.aksi && b.aksi !== filter.aksi) return false
      const tanggal = b.waktu.slice(0, 10)
      if (filter.dari && tanggal < filter.dari) return false
      if (filter.sampai && tanggal > filter.sampai) return false
      if (!kata) return true
      return [b.id, b.pelaku, b.modul, b.entitas, b.aksi, b.nilai].some((v) => v.toLowerCase().includes(kata))
    })
  }, [filter])

  const totalHalaman = Math.max(1, Math.ceil(tersaring.length / ukuran))
  const halamanAman = Math.min(halaman, totalHalaman)
  const potongan = tersaring.slice((halamanAman - 1) * ukuran, halamanAman * ukuran)

  const ubahFilter = (patch: Partial<NilaiFilterAudit>) => setFilter((f) => ({ ...f, ...patch }))

  const ekspor = () => {
    if (!bolehEkspor) return
    try {
      const nama = eksporAuditCsv(tersaring)
      toast.success(`Ekspor selesai: ${nama}`, {
        description: `${tersaring.length} baris audit diunduh sebagai CSV.`,
      })
    } catch {
      toast.error('Gagal mengekspor berkas audit.')
    }
  }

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

      <AuditFilterBar
        nilai={filter}
        onUbah={ubahFilter}
        onReset={() => setFilter(FILTER_AWAL)}
        onEkspor={ekspor}
        bolehEkspor={bolehEkspor}
        jumlahTersaring={tersaring.length}
        jumlahTotal={BARIS_AUDIT.length}
      />

      <DualScrollTableContainer freezeHeader>
        <table className="w-full min-w-[1040px] border-collapse text-left text-sm">
          <thead className="bg-[#1A284F] text-[11px] font-bold uppercase tracking-wide text-white">
            <tr>
              {KOLOM.map((k) => (
                <th key={k} className="whitespace-nowrap px-3 py-2.5">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {potongan.length === 0 ? (
              <tr>
                <td colSpan={KOLOM.length}>
                  <EmptyState
                    icon={SearchX}
                    title="Tidak ada baris audit"
                    description="Ubah kata kunci, modul, aksi, atau rentang tanggal."
                  />
                </td>
              </tr>
            ) : (
              potongan.map((b, i) => (
                <tr key={b.id} className={i % 2 ? 'bg-[#F4F6FC]/60' : 'bg-white'}>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-slate-500">{b.waktu}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-700">{b.pelaku}</td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span className="rounded-full bg-[#EAEFF9] px-2 py-0.5 text-[10px] font-semibold text-[#1E3A6E]">
                      {b.modul}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-[#1A284F]">{b.entitas}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs font-semibold text-slate-600">{b.aksi}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{b.nilai}</td>
                  <td className="max-w-[260px] truncate px-3 py-2 text-xs text-slate-500" title={b.alasan}>
                    {b.alasan || '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </DualScrollTableContainer>

      <TablePaginationBar
        totalItems={tersaring.length}
        currentPage={halamanAman}
        pageSize={ukuran}
        onPageChange={setHalaman}
        onPageSizeChange={setUkuran}
        itemLabel="baris audit"
      />
    </div>
  )
}
