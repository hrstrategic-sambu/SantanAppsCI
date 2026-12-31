import { useCallback, useEffect, useState } from 'react'
import { Inbox, Info, RotateCcw, Search, ShieldCheck } from 'lucide-react'
import { antreanNilai, type BarisAntreanNilai } from '@/app/api/penilaian'
import EmptyState from '@/app/components/ui/EmptyState'
import { UNIT_USAHA } from '@/app/data/unitUsaha'
import AntreanNilaiTable from '@/app/pages/penilaian/AntreanNilaiTable'
import FormPenilaian from '@/app/pages/penilaian/FormPenilaian'

/**
 * Penilaian Ideation (PR-303): antrean ide pada cakupan departemen penilai → pilih ide →
 * layar gate + skoring. Izin & cakupan ditegakkan server (`ide.nilai`).
 */
export default function PenilaianIdeationPage() {
  const [cari, setCari] = useState('')
  const [unit, setUnit] = useState('')
  const [status, setStatus] = useState('')
  const [baris, setBaris] = useState<BarisAntreanNilai[] | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')
  const [dipilih, setDipilih] = useState<string | null>(null)

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await antreanNilai({ cari, unit, status, ukuran: 100 })
    if (res.ok) {
      setOffline(false)
      setBaris(res.data.baris)
    } else if (res.offline) {
      setOffline(true)
      setBaris(null)
    } else {
      setOffline(false)
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [cari, unit, status])

  useEffect(() => {
    const tunda = setTimeout(() => {
      void muat()
    }, 300)
    return () => clearTimeout(tunda)
  }, [muat])

  if (dipilih) {
    return (
      <FormPenilaian
        ideaCode={dipilih}
        onKembali={() => setDipilih(null)}
        onSelesai={() => {
          void muat()
        }}
      />
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <ShieldCheck className="h-5 w-5" />
          Penilaian Ideation
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Ide pada cakupan departemen Anda: gate 4 kriteria gugur → skoring 3 aspek (30/30/40) → rekomendasi otomatis
          (≥ 80 direkomendasikan · 65–79 perlu revisi · ≥ 65 masuk antrean implementasi).
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari judul / IDEA CODE…"
            className="w-full rounded-xl border border-slate-200 bg-[#f3f3f5] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1A284F] focus:bg-white"
          />
        </div>
        <select
          aria-label="Unit Usaha"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#1A284F]"
        >
          <option value="">Semua unit</option>
          {UNIT_USAHA.map((u) => (
            <option key={u.uid} value={u.unit}>
              {u.unit}
            </option>
          ))}
        </select>
        <div className="flex overflow-hidden rounded-xl border border-slate-200">
          {[
            { kode: '', label: 'Semua' },
            { kode: 'belum', label: 'Belum dinilai' },
            { kode: 'sudah', label: 'Sudah dinilai' },
          ].map((o) => (
            <button
              key={o.kode}
              type="button"
              onClick={() => setStatus(o.kode)}
              aria-pressed={status === o.kode}
              className={
                status === o.kode
                  ? 'bg-[#1A284F] px-3 py-2 text-xs font-semibold text-white'
                  : 'bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-[#F4F6FC]'
              }
            >
              {o.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setCari('')
            setUnit('')
            setStatus('')
          }}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-[#F4F6FC] hover:text-[#1A284F]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Server /api belum aktif — antrean penilaian belum dapat dimuat.</span>
        </div>
      )}

      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {baris && baris.length > 0 ? (
          <AntreanNilaiTable baris={baris} onPilih={setDipilih} />
        ) : (
          <EmptyState
            icon={Inbox}
            title={memuat ? 'Memuat antrean…' : offline ? 'Belum tersambung ke /api' : 'Tidak ada ide pada filter ini'}
            description="Ubah filter atau pastikan peran PIC/CI Advocate/Komite sudah memiliki cakupan departemen."
          />
        )}
      </div>
    </div>
  )
}
