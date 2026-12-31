import { useCallback, useEffect, useMemo, useState } from 'react'
import { Inbox, RotateCcw, Search, ShieldCheck } from 'lucide-react'
import { antreanNilai, type BarisAntreanNilai, type HasilNilai } from '@/app/api/penilaian'
import EmptyState from '@/app/components/ui/EmptyState'
import { ANTREAN_PENILAIAN_DEMO } from '@/app/data/demoPenilaian'
import AntreanNilaiTable from '@/app/pages/penilaian/AntreanNilaiTable'
import FormPenilaian from '@/app/pages/penilaian/FormPenilaian'
import { bagianTanggal, KELAS_STATUS } from '@/app/pages/penilaian/konstanta'
import { cn } from '@/app/utils/cn'

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const STATUS = [
  { kode: '', label: 'Semua', kelas: 'border-slate-200 bg-white text-slate-600' },
  { kode: 'BELUM', label: 'Belum Dinilai', kelas: KELAS_STATUS.BELUM },
  { kode: 'PERLU_REVISI_PEMATANGAN', label: 'Perlu Revisi / Pematangan Ide', kelas: KELAS_STATUS.PERLU_REVISI_PEMATANGAN },
  { kode: 'DIREKOMENDASIKAN', label: 'Direkomendasikan', kelas: KELAS_STATUS.DIREKOMENDASIKAN },
  { kode: 'TIDAK_DIREKOMENDASIKAN', label: 'Tidak Direkomendasikan', kelas: KELAS_STATUS.TIDAK_DIREKOMENDASIKAN },
]
const FILTER_AWAL = { unit: '', divisi: '', departemen: '', tahun: '', bulan: '' }
const unik = (xs: string[]) => [...new Set(xs.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'))

/** Penilaian Ideation (PR-303): daftar ide dari Form Ideation, filter, pencarian, dan layar penilaian. */
export default function PenilaianIdeationPage() {
  const [semua, setSemua] = useState<BarisAntreanNilai[]>([])
  const [filter, setFilter] = useState(FILTER_AWAL)
  const [cari, setCari] = useState('')
  const [status, setStatus] = useState('')
  const [memuat, setMemuat] = useState(true)
  const [demo, setDemo] = useState(false)
  const [galat, setGalat] = useState('')
  const [dipilih, setDipilih] = useState<string | null>(null)

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await antreanNilai({ ukuran: 1000 })
    if (res.ok) {
      setSemua(res.data.baris)
      setDemo(false)
    } else if (res.offline) {
      setSemua(ANTREAN_PENILAIAN_DEMO)
      setDemo(true)
    } else {
      setSemua([])
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [])

  useEffect(() => {
    void muat()
  }, [muat])

  const opsi = useMemo(() => {
    const unit = semua.filter((b) => !filter.unit || b.unit_usaha_karyawan === filter.unit)
    const divisi = unit.filter((b) => !filter.divisi || b.divisi_karyawan === filter.divisi)
    return {
      unit: unik(semua.map((b) => b.unit_usaha_karyawan)),
      divisi: unik(unit.map((b) => b.divisi_karyawan)),
      departemen: unik(divisi.map((b) => b.departemen_karyawan)),
      tahun: unik(semua.map((b) => bagianTanggal(b.dikirim_pada).tahun)).reverse(),
    }
  }, [semua, filter.unit, filter.divisi])

  const dasar = useMemo(() => semua.filter((b) => {
    const t = bagianTanggal(b.dikirim_pada)
    return (!filter.unit || b.unit_usaha_karyawan === filter.unit) && (!filter.divisi || b.divisi_karyawan === filter.divisi) && (!filter.departemen || b.departemen_karyawan === filter.departemen) && (!filter.tahun || t.tahun === filter.tahun) && (!filter.bulan || t.bulan === filter.bulan)
  }), [semua, filter])

  const baris = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return dasar.filter((b) => {
      const cocokCari = !q || [b.idea_code, b.judul, b.nama_pengusul, b.nik, b.jabatan].some((v) => v?.toLowerCase().includes(q))
      const rekom = b.ide_penilaian?.status_rekomendasi
      const cocokStatus = !status || (status === 'BELUM' ? !b.sudah_dinilai : rekom === status)
      return cocokCari && cocokStatus
    })
  }, [dasar, cari, status])

  const jumlahSudah = dasar.filter((b) => b.sudah_dinilai).length
  const ubahFilter = (kunci: keyof typeof FILTER_AWAL, nilai: string) => setFilter((f) => ({ ...f, [kunci]: nilai, ...(kunci === 'unit' ? { divisi: '', departemen: '' } : kunci === 'divisi' ? { departemen: '' } : {}) }))

  const selesai = (hasil: HasilNilai, simulasi: boolean) => {
    if (!simulasi) {
      void muat()
      return
    }
    setSemua((daftar) => daftar.map((b) => b.idea_code !== hasil.idea_code ? b : {
      ...b,
      kategori_project: hasil.kategori_project,
      status: hasil.status_tindak_lanjut,
      sudah_dinilai: true,
      ide_penilaian: { nilai: hasil.nilai, status_rekomendasi: hasil.status_rekomendasi, hasil_tahap_1: hasil.hasil_tahap_1, tanggal_dinilai: new Date().toISOString(), reviewer_nama: 'DEMO' },
    }))
  }

  if (dipilih) return <FormPenilaian ideaCode={dipilih} onKembali={() => setDipilih(null)} onSelesai={selesai} />

  const select = 'min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-colors focus:border-[#1E376D]'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]"><ShieldCheck className="h-5 w-5" />Penilaian Ideation</h1>
          <p className="mt-1 text-sm text-slate-500">Nilai ide yang dikirim karyawan melalui Form Ideation.</p>
        </div>
        {demo && <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800">DATA DUMMY</span>}
      </div>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))_auto]">
          <select aria-label="Unit Usaha" value={filter.unit} onChange={(e) => ubahFilter('unit', e.target.value)} className={select}><option value="">Unit Usaha: Semua</option>{opsi.unit.map((v) => <option key={v} value={v}>{v}</option>)}</select>
          <select aria-label="Divisi" value={filter.divisi} onChange={(e) => ubahFilter('divisi', e.target.value)} className={select}><option value="">Divisi: Semua</option>{opsi.divisi.map((v) => <option key={v} value={v}>{v}</option>)}</select>
          <select aria-label="Departemen" value={filter.departemen} onChange={(e) => ubahFilter('departemen', e.target.value)} className={select}><option value="">Departemen: Semua</option>{opsi.departemen.map((v) => <option key={v} value={v}>{v}</option>)}</select>
          <select aria-label="Tahun" value={filter.tahun} onChange={(e) => ubahFilter('tahun', e.target.value)} className={select}><option value="">Tahun: Semua</option>{opsi.tahun.map((v) => <option key={v} value={v}>{v}</option>)}</select>
          <select aria-label="Bulan" value={filter.bulan} onChange={(e) => ubahFilter('bulan', e.target.value)} className={select}><option value="">Bulan: Semua</option>{BULAN.map((v, i) => <option key={v} value={String(i + 1).padStart(2, '0')}>{v}</option>)}</select>
          <button type="button" onClick={() => setFilter(FILTER_AWAL)} title="Reset filter" aria-label="Reset filter" className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-[#EAF4FA] hover:text-[#1E6091]"><RotateCcw className="h-4 w-4" /></button>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className={cn('rounded-full border px-2.5 py-1 text-[11px] font-semibold', KELAS_STATUS.BELUM)}>Belum dinilai {dasar.length - jumlahSudah}</span>
          <span className={cn('rounded-full border px-2.5 py-1 text-[11px] font-semibold', KELAS_STATUS.SUDAH)}>Sudah dinilai {jumlahSudah}</span>
        </div>

        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <label className="relative min-w-[260px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari pengusul, ID karyawan, jabatan, ID ide, atau judul…" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#1E376D] focus:bg-white" />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {STATUS.map((s) => <button key={s.kode} type="button" onClick={() => setStatus(s.kode)} aria-pressed={status === s.kode} className={cn('rounded-full border px-3 py-1.5 text-xs font-semibold transition-all', s.kelas, status === s.kode ? 'ring-2 ring-[#1E376D]/25 ring-offset-1' : 'opacity-75 hover:opacity-100')}>{s.label}</button>)}
          </div>
        </div>
      </section>

      {galat && <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {baris.length > 0 ? <AntreanNilaiTable baris={baris} onPilih={setDipilih} /> : <EmptyState icon={Inbox} title={memuat ? 'Memuat daftar ide…' : 'Tidak ada ide pada filter ini'} description="Ubah filter atau kata pencarian." />}
      </div>
    </div>
  )
}
