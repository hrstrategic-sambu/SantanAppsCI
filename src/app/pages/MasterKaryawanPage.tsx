import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Info, Users } from 'lucide-react'
import { useLang } from '@/app/context/LangContext'
import { bacaSesi } from '@/app/auth/session'
import { daftarKaryawan, type HasilDaftarKaryawan } from '@/app/api/master'
import TablePaginationBar from '@/app/components/ui/TablePaginationBar'
import KaryawanFilterBar, {
  FILTER_KARYAWAN_AWAL,
  type FilterKaryawan,
} from '@/app/pages/master/KaryawanFilterBar'
import KaryawanTable from '@/app/pages/master/KaryawanTable'
import UnggahPanel from '@/app/pages/master/UnggahPanel'

/**
 * Master Karyawan (PR-201, FR-MK-007): daftar + filter + paginasi (`master?action=karyawan`)
 * dan panel unggah format 12 kolom (`master?action=unggah`). Otorisasi tetap di server
 * (RBAC `master_karyawan.*` = ADMINISTRATOR).
 */
export default function MasterKaryawanPage() {
  const { t } = useLang()
  const sesi = bacaSesi()
  const bolehUnggah = Boolean(sesi?.peran.includes('ADMINISTRATOR'))

  const [filter, setFilter] = useState<FilterKaryawan>(FILTER_KARYAWAN_AWAL)
  const [halaman, setHalaman] = useState(1)
  const [ukuran, setUkuran] = useState(25)
  const [data, setData] = useState<HasilDaftarKaryawan | null>(null)
  const [memuat, setMemuat] = useState(false)
  const [galat, setGalat] = useState('')
  const [offline, setOffline] = useState(false)
  const [panelUnggah, setPanelUnggah] = useState(false)

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await daftarKaryawan({ ...filter, halaman, ukuran })
    if (res.ok) {
      setOffline(false)
      setData(res.data)
    } else if (res.offline) {
      setOffline(true)
      setData(null)
    } else {
      setOffline(false)
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [filter, halaman, ukuran])

  useEffect(() => {
    const tunda = setTimeout(() => {
      void muat()
    }, 300)
    return () => clearTimeout(tunda)
  }, [muat])

  const ubahFilter = (patch: Partial<FilterKaryawan>) => {
    setFilter((f) => ({ ...f, ...patch }))
    setHalaman(1)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
            <Users className="h-5 w-5" />
            {t('nav.master.karyawan')}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            Rujukan utama NAMA / DIVISI / DEPARTEMEN seluruh modul (BR-206). ID KARYAWAN adalah kode unik sekaligus
            kredensial login.{' '}
            {bolehUnggah ? 'Anda dapat mengunggah berkas format 12 kolom.' : 'Unggah hanya untuk Administrator.'}
          </p>
        </div>
        {data && (
          <span className="rounded-full border border-slate-200 bg-[#F4F6FC] px-3 py-1 text-[11px] font-semibold text-[#1A284F]">
            {data.total} karyawan
          </span>
        )}
      </div>

      <KaryawanFilterBar
        nilai={filter}
        onUbah={ubahFilter}
        onReset={() => {
          setFilter(FILTER_KARYAWAN_AWAL)
          setHalaman(1)
        }}
        onBukaUnggah={() => setPanelUnggah((v) => !v)}
        bolehUnggah={bolehUnggah}
      />

      {panelUnggah && bolehUnggah && (
        <UnggahPanel onSelesai={() => void muat()} onTutup={() => setPanelUnggah(false)} />
      )}

      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Server <code>/api</code> belum aktif (mode pratinjau statis). Tabel master akan terisi setelah aplikasi
            dijalankan di Vercel / <code>vercel dev</code> dengan env Supabase.
          </span>
        </div>
      )}

      {galat && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{galat}</span>
        </div>
      )}

      <KaryawanTable
        baris={data?.baris ?? []}
        memuat={memuat}
        offline={offline}
        nomorAwal={(halaman - 1) * ukuran + 1}
      />

      {data && (
        <TablePaginationBar
          totalItems={data.total}
          currentPage={halaman}
          pageSize={ukuran}
          onPageChange={setHalaman}
          onPageSizeChange={setUkuran}
          itemLabel="karyawan"
        />
      )}

      <p className="text-[11px] text-slate-500">
        Tanda <strong>*</strong> pada kolom PERAN CI = override manual Administrator (D-02); endpoint override
        (FR-MK-011) belum diaktifkan.
      </p>
    </div>
  )
}
