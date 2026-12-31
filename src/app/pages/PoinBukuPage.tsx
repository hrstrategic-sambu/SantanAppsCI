import { useCallback, useEffect, useState } from 'react'
import { Coins, Info, RotateCcw } from 'lucide-react'
import { ambilSaldo, daftarBuku, type BarisBuku, type SaldoPoin } from '@/app/api/poin'
import EmptyState from '@/app/components/ui/EmptyState'
import TablePaginationBar from '@/app/components/ui/TablePaginationBar'
import SaldoCards from '@/app/pages/poin/SaldoCards'
import BukuTable from '@/app/pages/poin/BukuTable'
import { JENIS_POIN, TAHAP_POIN } from '@/app/pages/poin/konstanta'

const TAHUN_INI = new Date().getFullYear()
const kelasInput =
  'rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#1A284F]'

/**
 * Buku Poin & Saldo (PR-702, PR-703): kartu saldo dari `v_saldo_poin` + tabel buku poin
 * append-only berfilter tahun/tahap/jenis dengan paginasi (FR-POIN-002).
 */
export default function PoinBukuPage() {
  const [tahun, setTahun] = useState(TAHUN_INI)
  const [tahap, setTahap] = useState('')
  const [jenis, setJenis] = useState('')
  const [halaman, setHalaman] = useState(1)
  const [ukuran, setUkuran] = useState(50)
  const [saldo, setSaldo] = useState<SaldoPoin | null>(null)
  const [baris, setBaris] = useState<BarisBuku[] | null>(null)
  const [total, setTotal] = useState(0)
  const [memuat, setMemuat] = useState(true)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const [rSaldo, rBuku] = await Promise.all([
      ambilSaldo(),
      daftarBuku({ tahun, tahap, jenis, halaman, ukuran }),
    ])
    if (rSaldo.offline || rBuku.offline) {
      setOffline(true)
      setBaris(null)
      setMemuat(false)
      return
    }
    setOffline(false)
    if (rSaldo.ok) setSaldo(rSaldo.data.saldo)
    if (rBuku.ok) {
      setBaris(rBuku.data.baris)
      setTotal(rBuku.data.total)
    } else if (!rBuku.ok && !rBuku.offline) {
      setGalat(`${rBuku.kode}: ${rBuku.pesan}`)
    }
    setMemuat(false)
  }, [tahun, tahap, jenis, halaman, ukuran])

  useEffect(() => {
    void muat()
  }, [muat])

  const ubahFilter = (fn: () => void) => {
    fn()
    setHalaman(1)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <Coins className="h-5 w-5" />
          Buku Poin &amp; Saldo
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Buku Poin bersifat append-only (BR-601): kesalahan tidak diedit, dikoreksi lewat baris <strong>KOREKSI</strong>.
          Saldo = masuk − terpakai (diserahkan) − ditahan (diajukan / siap diambil).
        </p>
      </div>

      <SaldoCards saldo={saldo} />

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <select aria-label="Tahun siklus" value={tahun} onChange={(e) => ubahFilter(() => setTahun(Number(e.target.value)))} className={kelasInput}>
          {[TAHUN_INI - 1, TAHUN_INI, TAHUN_INI + 1].map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select aria-label="Tahap" value={tahap} onChange={(e) => ubahFilter(() => setTahap(e.target.value))} className={kelasInput}>
          <option value="">Semua tahap</option>
          {TAHAP_POIN.map((t) => (
            <option key={t.kode} value={t.kode}>
              {t.label}
            </option>
          ))}
        </select>
        <select aria-label="Jenis" value={jenis} onChange={(e) => ubahFilter(() => setJenis(e.target.value))} className={kelasInput}>
          <option value="">Semua jenis</option>
          {JENIS_POIN.map((j) => (
            <option key={j.kode} value={j.kode}>
              {j.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setTahun(TAHUN_INI)
            setTahap('')
            setJenis('')
            setHalaman(1)
          }}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-[#F4F6FC] hover:text-[#1A284F]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
        <span className="ml-auto text-xs text-slate-500">
          <strong className="tabular-nums text-[#1A284F]">{total}</strong> baris
        </span>
      </div>

      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Server /api belum aktif — saldo &amp; buku poin belum dapat dimuat.</span>
        </div>
      )}
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {baris && baris.length > 0 ? (
          <BukuTable baris={baris} />
        ) : (
          <EmptyState
            icon={Coins}
            title={memuat ? 'Memuat buku poin…' : offline ? 'Belum tersambung ke /api' : 'Belum ada mutasi poin'}
            description="Mutasi tercatat saat ide/proyek berpoin diselesaikan atau lewat koreksi Komite."
          />
        )}
      </div>

      <TablePaginationBar
        totalItems={total}
        currentPage={halaman}
        pageSize={ukuran}
        onPageChange={setHalaman}
        onPageSizeChange={setUkuran}
        pageSizeOptions={[25, 50, 100]}
        itemLabel="mutasi poin"
      />
    </div>
  )
}
