import { useCallback, useEffect, useState } from 'react'
import { Info, ListTodo, RotateCcw, Search } from 'lucide-react'
import { daftarImplementasi, type BarisPapan } from '@/app/api/implementasi'
import EmptyState from '@/app/components/ui/EmptyState'
import { UNIT_USAHA } from '@/app/data/unitUsaha'
import PapanKanban from '@/app/pages/implementasi/PapanKanban'
import PanelDetail from '@/app/pages/implementasi/PanelDetail'

/**
 * Implementasi / Tindak Lanjut (PR-401): papan Kanban 6 kolom (`GET /api/implementasi`)
 * + panel detail proyek (tim, transisi status, riwayat, Lesson Learned).
 */
export default function ImplementasiPage() {
  const [cari, setCari] = useState('')
  const [unit, setUnit] = useState('')
  const [baris, setBaris] = useState<BarisPapan[] | null>(null)
  const [total, setTotal] = useState(0)
  const [memuat, setMemuat] = useState(true)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')
  const [dipilih, setDipilih] = useState<string | null>(null)

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await daftarImplementasi({ cari, unit, ukuran: 200 })
    if (res.ok) {
      setOffline(false)
      setBaris(res.data.baris)
      setTotal(res.data.ringkasan.total)
    } else if (res.offline) {
      setOffline(true)
      setBaris(null)
    } else {
      setOffline(false)
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [cari, unit])

  useEffect(() => {
    const tunda = setTimeout(() => {
      void muat()
    }, 300)
    return () => clearTimeout(tunda)
  }, [muat])

  if (dipilih) {
    return (
      <PanelDetail
        ideaCode={dipilih}
        onKembali={() => setDipilih(null)}
        onBerubah={() => {
          void muat()
        }}
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
            <ListTodo className="h-5 w-5" />
            Implementasi / Tindak Lanjut
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            Papan 6 kolom status (BR-311). Klik kartu untuk mengelola tim (BR-316), mengubah status sesuai state machine
            (FR-IMP-002), dan mencatat Lesson Learned (BR-314). Label aging dihitung dari lama ide di antrean (BR-317).
          </p>
        </div>
        {baris && (
          <span className="rounded-full border border-slate-200 bg-[#F4F6FC] px-3 py-1 text-[11px] font-semibold text-[#1A284F]">
            {total} proyek
          </span>
        )}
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
        <button
          type="button"
          onClick={() => {
            setCari('')
            setUnit('')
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
          <span>Server /api belum aktif — papan implementasi belum dapat dimuat.</span>
        </div>
      )}

      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      {baris && baris.length > 0 ? (
        <PapanKanban baris={baris} onPilih={setDipilih} />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <EmptyState
            icon={ListTodo}
            title={memuat ? 'Memuat papan…' : offline ? 'Belum tersambung ke /api' : 'Belum ada proyek berstatus'}
            description="Ide dengan NILAI ≥ 65 otomatis masuk kolom ANTRIAN (BR-309)."
          />
        </div>
      )}

      <p className="text-[11px] text-slate-500">
        Cakupan departemen diterapkan pada papan (FR-RBAC-002): selain Komite/Administrator hanya melihat departemennya.
      </p>
    </div>
  )
}
