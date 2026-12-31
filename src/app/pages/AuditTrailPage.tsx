import { useEffect, useMemo, useState } from 'react'
import { History, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import { useLang } from '@/app/context/LangContext'
import { bacaSesi } from '@/app/auth/session'
import DualScrollTableContainer from '@/app/components/ui/DualScrollTableContainer'
import EmptyState from '@/app/components/ui/EmptyState'
import TablePaginationBar from '@/app/components/ui/TablePaginationBar'
import AuditFilterBar, { type NilaiFilterAudit } from '@/app/pages/audit/AuditFilterBar'
import { BARIS_AUDIT, type BarisAudit } from '@/app/data/demoAudit'
import {
  AKSI_AUDIT_SERVER,
  MODUL_AUDIT_SERVER,
  daftarAudit,
  type BarisAuditServer,
} from '@/app/api/dashboard'
import { eksporAuditCsv } from '@/app/utils/eksporCsv'

const KOLOM = ['Waktu', 'Pelaku', 'Modul', 'Entitas', 'Aksi', 'Sebelum → Sesudah', 'Alasan']

const FILTER_AWAL: NilaiFilterAudit = { cari: '', modul: '', aksi: '', dari: '', sampai: '' }
const BATAS_EKSPOR = 5000

function ringkasNilai(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  const teks = typeof v === 'string' ? v : JSON.stringify(v)
  return teks.length > 80 ? `${teks.slice(0, 77)}…` : teks
}

function petaBaris(b: BarisAuditServer): BarisAudit {
  const waktu = new Date(b.waktu)
  return {
    id: b.id,
    waktu: Number.isNaN(waktu.getTime())
      ? b.waktu
      : waktu.toLocaleString('sv-SE', { hour12: false }).slice(0, 16),
    pelaku: [b.pelaku_id_karyawan, b.pelaku_nama].filter(Boolean).join(' · ') || 'SISTEM',
    modul: b.modul,
    entitas: b.entitas_id ? `${b.entitas} ${b.entitas_id}` : b.entitas,
    aksi: b.aksi,
    nilai:
      b.nilai_sebelum === null && b.nilai_sesudah === null
        ? '—'
        : `${ringkasNilai(b.nilai_sebelum)} → ${ringkasNilai(b.nilai_sesudah)}`,
    alasan: b.alasan ?? '',
  }
}

/**
 * Audit Trail (FR-104, FR-AUDIT-003): tabel read-only append-only + filter + paginasi server
 * (`GET /api/dashboard?action=audit`) + ekspor CSV (hanya Komite/Administrator, BR-105).
 * Bila /api tidak tersedia (preview statis) → DATA DUMMY `demoAudit.ts` dengan filter lokal.
 */
export default function AuditTrailPage() {
  const { t } = useLang()
  const sesi = bacaSesi()
  const bolehEkspor = Boolean(sesi?.peran.some((p) => p === 'KOMITE' || p === 'ADMINISTRATOR'))

  const [filter, setFilter] = useState<NilaiFilterAudit>(FILTER_AWAL)
  const [halaman, setHalaman] = useState(1)
  const [ukuran, setUkuran] = useState(25)
  const [demo, setDemo] = useState(false)
  const [server, setServer] = useState<{ baris: BarisAudit[]; total: number } | null>(null)
  const [galat, setGalat] = useState('')
  const [mengekspor, setMengekspor] = useState(false)

  useEffect(() => {
    setHalaman(1)
  }, [filter, ukuran])

  useEffect(() => {
    let batal = false
    const tunda = setTimeout(() => {
      void daftarAudit({ ...filter, halaman, ukuran }).then((hasil) => {
        if (batal) return
        if (hasil.ok) {
          setDemo(false)
          setGalat('')
          setServer({ baris: hasil.data.baris.map(petaBaris), total: hasil.data.total })
        } else if (hasil.offline) {
          setDemo(true)
          setServer(null)
        } else {
          setDemo(false)
          setServer({ baris: [], total: 0 })
          setGalat(`${hasil.kode}: ${hasil.pesan}`)
        }
      })
    }, 300)
    return () => {
      batal = true
      clearTimeout(tunda)
    }
  }, [filter, halaman, ukuran])

  // Mode demo: filter & paginasi lokal atas data dummy.
  const tersaringDemo = useMemo(() => {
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

  const totalItem = demo ? tersaringDemo.length : (server?.total ?? 0)
  const totalHalaman = Math.max(1, Math.ceil(totalItem / ukuran))
  const halamanAman = Math.min(halaman, totalHalaman)
  const potongan = demo
    ? tersaringDemo.slice((halamanAman - 1) * ukuran, halamanAman * ukuran)
    : (server?.baris ?? [])

  const ubahFilter = (patch: Partial<NilaiFilterAudit>) => setFilter((f) => ({ ...f, ...patch }))

  const ambilSemuaServer = async (): Promise<BarisAudit[] | null> => {
    const semua: BarisAudit[] = []
    for (let h = 1; semua.length < BATAS_EKSPOR; h += 1) {
      const hasil = await daftarAudit({ ...filter, halaman: h, ukuran: 200 })
      if (!hasil.ok) return null
      semua.push(...hasil.data.baris.map(petaBaris))
      if (semua.length >= hasil.data.total || hasil.data.baris.length === 0) break
    }
    return semua.slice(0, BATAS_EKSPOR)
  }

  const ekspor = async () => {
    if (!bolehEkspor || mengekspor) return
    setMengekspor(true)
    try {
      const baris = demo ? tersaringDemo : await ambilSemuaServer()
      if (!baris) {
        toast.error('Gagal mengambil data audit dari server.')
        return
      }
      const nama = eksporAuditCsv(baris)
      toast.success(`Ekspor selesai: ${nama}`, {
        description: `${baris.length} baris audit diunduh sebagai CSV.`,
      })
    } catch {
      toast.error('Gagal mengekspor berkas audit.')
    } finally {
      setMengekspor(false)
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
        onEkspor={() => void ekspor()}
        bolehEkspor={bolehEkspor && !mengekspor}
        jumlahTersaring={totalItem}
        jumlahTotal={demo ? BARIS_AUDIT.length : totalItem}
        demo={demo}
        opsiModul={demo ? undefined : MODUL_AUDIT_SERVER}
        opsiAksi={demo ? undefined : AKSI_AUDIT_SERVER}
      />

      {galat && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">{galat}</div>
      )}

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
        totalItems={totalItem}
        currentPage={halamanAman}
        pageSize={ukuran}
        onPageChange={setHalaman}
        onPageSizeChange={setUkuran}
        itemLabel="baris audit"
      />
    </div>
  )
}
