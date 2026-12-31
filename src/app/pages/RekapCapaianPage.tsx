import { useCallback, useEffect, useState } from 'react'
import { Calculator, Info, Layers } from 'lucide-react'
import { toast } from 'sonner'
import { ambilRekap, daftarRekap, finalkanRekap, hitungRekap, type BarisRekap, type ProsesRekap } from '@/app/api/rekap'
import EmptyState from '@/app/components/ui/EmptyState'
import RekapProsesList from '@/app/pages/rekap/RekapProsesList'
import RekapBarisTable from '@/app/pages/rekap/RekapBarisTable'

const TAHUN_INI = new Date().getFullYear()
const kelasInput =
  'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-[#1A284F]'

/** Rekap Capaian CI (PR-801, FR-REK-003): hitung, pratinjau baris internal, finalisasi (BR-712). */
export default function RekapCapaianPage() {
  const [tahun, setTahun] = useState(TAHUN_INI)
  const [daftar, setDaftar] = useState<ProsesRekap[] | null>(null)
  const [terpilih, setTerpilih] = useState<{ proses: ProsesRekap; baris: BarisRekap[] } | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [menghitung, setMenghitung] = useState(false)
  const [memprosesId, setMemprosesId] = useState<string | null>(null)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await daftarRekap(tahun)
    if (res.ok) {
      setOffline(false)
      setDaftar(res.data.daftar)
    } else if (res.offline) {
      setOffline(true)
      setDaftar(null)
    } else {
      setOffline(false)
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [tahun])

  useEffect(() => {
    void muat()
  }, [muat])

  const lihat = async (id: string) => {
    setGalat('')
    const res = await ambilRekap(id)
    if (res.ok) setTerpilih({ proses: res.data.proses, baris: res.data.baris })
    else if (res.offline) setGalat('Server /api belum aktif.')
    else setGalat(`${res.kode}: ${res.pesan}`)
  }

  const hitung = async () => {
    setMenghitung(true)
    setGalat('')
    const res = await hitungRekap(tahun)
    if (res.ok) {
      toast.success(
        `Rekap ${res.data.tahun_siklus} dihitung · ${res.data.jumlah_karyawan} karyawan · ${res.data.jumlah_baris} baris`,
      )
      await muat()
      await lihat(res.data.rekap_id)
    } else if (res.offline) {
      setGalat('Server /api belum aktif — rekap belum dapat dihitung.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMenghitung(false)
  }

  const finalkan = async (p: ProsesRekap) => {
    setMemprosesId(p.id)
    setGalat('')
    const res = await finalkanRekap(p.id)
    if (res.ok) {
      toast.success(`Rekap ${res.data.tahun_siklus} difinalkan`)
      await muat()
      if (terpilih?.proses.id === p.id) await lihat(p.id)
    } else if (res.offline) {
      setGalat('Server /api belum aktif — finalisasi belum tersimpan.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemprosesId(null)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <Layers className="h-5 w-5" />
          Rekap Capaian CI
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Satu baris per (ID KARYAWAN, KODE KPI) bagi karyawan aktif (BR-701). NILAI tanpa data pengukuran ditulis
          &ldquo;-&rdquo; dengan SCORE 0 (BR-703); hanya rekap FINAL yang boleh diekspor ke POJS (BR-712).
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <select aria-label="Tahun siklus" value={tahun} onChange={(e) => setTahun(Number(e.target.value))} className={kelasInput}>
          {[TAHUN_INI - 1, TAHUN_INI, TAHUN_INI + 1].map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void hitung()}
          disabled={menghitung}
          className={
            menghitung
              ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white opacity-60'
              : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
          }
        >
          <Calculator className="h-3.5 w-3.5" />
          {menghitung ? 'Menghitung…' : 'Hitung rekap'}
        </button>
      </div>

      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Server /api belum aktif — rekap belum dapat dimuat.</span>
        </div>
      )}
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      {daftar && daftar.length > 0 ? (
        <RekapProsesList
          daftar={daftar}
          terpilihId={terpilih?.proses.id ?? null}
          onPilih={(id) => void lihat(id)}
          onFinalkan={(p) => void finalkan(p)}
          memprosesId={memprosesId}
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <EmptyState
            icon={Layers}
            title={memuat ? 'Memuat rekap…' : offline ? 'Belum tersambung ke /api' : `Belum ada rekap untuk ${tahun}`}
            description="Tekan Hitung rekap untuk menghasilkan rekap DRAF dari master, KPI, dan ide tahun siklus ini."
          />
        </div>
      )}

      {terpilih && (
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-[#1A284F]">
            Baris rekap {terpilih.proses.tahun_siklus} · {terpilih.proses.status} · {terpilih.baris.length} baris
          </h2>
          <RekapBarisTable baris={terpilih.baris} />
          <p className="text-[11px] text-slate-500">
            Kolom STATUS (internal) = ambang 0,7 internal (D-06) dan tidak pernah diekspor (BR-705).
          </p>
        </section>
      )}
    </div>
  )
}
