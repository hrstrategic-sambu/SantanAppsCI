import { useCallback, useEffect, useState } from 'react'
import { Download, FileSpreadsheet, Info } from 'lucide-react'
import * as XLSX from 'xlsx'
import { toast } from 'sonner'
import { daftarRekap, eksporPojs, type ProsesRekap } from '@/app/api/rekap'
import { UNIT_USAHA } from '@/app/data/unitUsaha'
import { KELAS_STATUS_REKAP, tanggalWaktu } from '@/app/pages/rekap/konstanta'

const TAHUN_INI = new Date().getFullYear()
const kelasInput =
  'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-[#1A284F]'

/**
 * Ekspor 16 Kolom POJS (PR-802, FR-REK-004): pilih rekap (FINAL diutamakan) + filter
 * unit/divisi/departemen → POST /api/rekap/ekspor → berkas .xlsx dibentuk SheetJS di klien.
 * Kolom internal (STATUS, TOTAL NILAI, METODE, UOM, FORMULA, FINAL SCORE) tidak diekspor (BR-705).
 */
export default function RekapEksporPage() {
  const [tahun, setTahun] = useState(TAHUN_INI)
  const [daftar, setDaftar] = useState<ProsesRekap[] | null>(null)
  const [rekapId, setRekapId] = useState('')
  const [unit, setUnit] = useState('')
  const [divisi, setDivisi] = useState('')
  const [departemen, setDepartemen] = useState('')
  const [memuat, setMemuat] = useState(true)
  const [memproses, setMemproses] = useState(false)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')
  const [hasil, setHasil] = useState<{
    nama_berkas: string
    jumlah_baris: number
    checksum: string
    status_rekap: string
    rekap_id: string
    tahun_siklus: number
  } | null>(null)

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await daftarRekap(tahun)
    if (res.ok) {
      setOffline(false)
      setDaftar(res.data.daftar)
      const final = res.data.daftar.find((p) => p.status === 'FINAL')
      setRekapId(final?.id ?? res.data.daftar[0]?.id ?? '')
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

  const unduh = async () => {
    setMemproses(true)
    setGalat('')
    const res = await eksporPojs({
      rekap_id: rekapId || undefined,
      tahun,
      filter: { unit: unit || undefined, divisi: divisi || undefined, departemen: departemen || undefined },
    })
    if (res.ok) {
      const ws = XLSX.utils.aoa_to_sheet([res.data.header, ...res.data.rows])
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'POJS')
      XLSX.writeFile(wb, res.data.nama_berkas)
      setHasil({
        nama_berkas: res.data.nama_berkas,
        jumlah_baris: res.data.jumlah_baris,
        checksum: res.data.checksum,
        status_rekap: res.data.status_rekap,
        rekap_id: res.data.rekap_id,
        tahun_siklus: res.data.tahun_siklus,
      })
      toast.success(`Ekspor ${res.data.nama_berkas} · ${res.data.jumlah_baris} baris`)
    } else if (res.offline) {
      setGalat('Server /api belum aktif — ekspor belum dapat dilakukan.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemproses(false)
  }

  const terpilih = daftar?.find((p) => p.id === rekapId) ?? null

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <FileSpreadsheet className="h-5 w-5" />
          Ekspor 16 Kolom POJS
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Urutan kolom persis BR-707: No, ID KARYAWAN, NAMA, UNIT USAHA, DIVISI, DEPARTEMEN, PERAN, DEFINISI PERAN,
          KODE, INDIKATOR PENILAIAN, DEFINISI, NILAI, BOBOT, TARGET, SCORE, DATA PENDUKUNG. Setiap ekspor tercatat di
          log ekspor (FR-REK-006).
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <label className="text-[11px] text-slate-500">
          Tahun siklus
          <select
            aria-label="Tahun siklus"
            value={tahun}
            onChange={(e) => setTahun(Number(e.target.value))}
            className={`block ${kelasInput}`}
          >
            {[TAHUN_INI - 1, TAHUN_INI, TAHUN_INI + 1].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-[220px] flex-1 text-[11px] text-slate-500">
          Rekap
          <select
            aria-label="Rekap"
            value={rekapId}
            onChange={(e) => setRekapId(e.target.value)}
            className={`block w-full ${kelasInput}`}
          >
            <option value="">— pilih rekap —</option>
            {(daftar ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.status} · {tanggalWaktu(p.dihitung_pada)} · {p.jumlah_baris} baris ({p.id.slice(0, 8)})
              </option>
            ))}
          </select>
        </label>
        <label className="text-[11px] text-slate-500">
          Unit Usaha
          <select
            aria-label="Unit Usaha"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className={`block ${kelasInput}`}
          >
            <option value="">Semua unit</option>
            {UNIT_USAHA.map((u) => (
              <option key={u.uid} value={u.unit}>
                {u.unit}
              </option>
            ))}
          </select>
        </label>
        <label className="text-[11px] text-slate-500">
          Divisi
          <input value={divisi} onChange={(e) => setDivisi(e.target.value)} className={`block w-28 ${kelasInput}`} />
        </label>
        <label className="text-[11px] text-slate-500">
          Departemen
          <input
            value={departemen}
            onChange={(e) => setDepartemen(e.target.value)}
            className={`block w-32 ${kelasInput}`}
          />
        </label>
        <button
          type="button"
          onClick={() => void unduh()}
          disabled={memproses || memuat}
          className={
            memproses || memuat
              ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-500'
              : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
          }
        >
          <Download className="h-3.5 w-3.5" />
          {memproses ? 'Menyusun…' : 'Unduh Excel (16 kolom)'}
        </button>
      </div>

      {terpilih && (
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
          <span className={`rounded-full px-2.5 py-1 font-bold ${KELAS_STATUS_REKAP[terpilih.status] ?? 'bg-slate-100 text-slate-600'}`}>
            {terpilih.status}
          </span>
          <span>
            {terpilih.jumlah_karyawan} karyawan · {terpilih.jumlah_baris} baris · checksum{' '}
            <span className="font-mono">{(terpilih.checksum ?? '—').slice(0, 16)}…</span>
          </span>
          {terpilih.status !== 'FINAL' && (
            <span className="rounded-full bg-[#FDF3E6] px-2.5 py-1 font-semibold text-[#8A5A17]">
              DRAF — finalisasi dulu di Rekap Capaian CI sebelum kirim POJS (BR-712)
            </span>
          )}
        </div>
      )}

      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Server /api belum aktif — daftar rekap belum dapat dimuat.</span>
        </div>
      )}
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      {hasil && (
        <div className="rounded-2xl border border-[#BBE0CE] bg-[#E6F4EE]/60 p-4 text-xs text-[#1E5C3A]">
          <p className="font-semibold">Berkas {hasil.nama_berkas} berhasil diunduh</p>
          <p className="mt-1">
            {hasil.jumlah_baris} baris · status rekap {hasil.status_rekap} · tahun siklus {hasil.tahun_siklus} · rekap{' '}
            <span className="font-mono">{hasil.rekap_id.slice(0, 8)}</span>
          </p>
          <p className="font-mono text-[10px] opacity-80">checksum {hasil.checksum}</p>
          <p className="mt-1">Log ekspor tercatat; validasi pra-unduh setara parser POJS (BR-708) sudah dijalankan server.</p>
        </div>
      )}
    </div>
  )
}
