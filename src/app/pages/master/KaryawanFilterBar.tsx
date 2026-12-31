import { RotateCcw, Search, Upload } from 'lucide-react'
import { UNIT_USAHA } from '@/app/data/unitUsaha'

export interface FilterKaryawan {
  cari: string
  unit: string
  divisi: string
  departemen: string
  aktif: string
}

export const FILTER_KARYAWAN_AWAL: FilterKaryawan = { cari: '', unit: '', divisi: '', departemen: '', aktif: '' }

/** Baris filter Master Karyawan (cari, unit usaha, divisi, departemen, status aktif). */
export default function KaryawanFilterBar({
  nilai,
  onUbah,
  onReset,
  onBukaUnggah,
  bolehUnggah,
}: {
  nilai: FilterKaryawan
  onUbah: (patch: Partial<FilterKaryawan>) => void
  onReset: () => void
  onBukaUnggah: () => void
  bolehUnggah: boolean
}) {
  const kelasInput =
    'rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#1A284F]'

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
      <div className="relative min-w-[200px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={nilai.cari}
          onChange={(e) => onUbah({ cari: e.target.value })}
          placeholder="Cari nama / ID Karyawan…"
          className="w-full rounded-xl border border-slate-200 bg-[#f3f3f5] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1A284F] focus:bg-white"
        />
      </div>

      <select aria-label="Unit Usaha" value={nilai.unit} onChange={(e) => onUbah({ unit: e.target.value })} className={kelasInput}>
        <option value="">Semua unit</option>
        {UNIT_USAHA.map((u) => (
          <option key={u.uid} value={u.unit}>
            {u.unit}
          </option>
        ))}
      </select>

      <input
        value={nilai.divisi}
        onChange={(e) => onUbah({ divisi: e.target.value })}
        placeholder="Divisi"
        className={`${kelasInput} w-32`}
      />
      <input
        value={nilai.departemen}
        onChange={(e) => onUbah({ departemen: e.target.value })}
        placeholder="Departemen"
        className={`${kelasInput} w-36`}
      />
      <select aria-label="Status aktif" value={nilai.aktif} onChange={(e) => onUbah({ aktif: e.target.value })} className={kelasInput}>
        <option value="">Semua status</option>
        <option value="true">Aktif</option>
        <option value="false">Nonaktif</option>
      </select>

      <button
        type="button"
        onClick={onReset}
        className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-[#F4F6FC] hover:text-[#1A284F]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reset
      </button>

      {bolehUnggah && (
        <button
          type="button"
          onClick={onBukaUnggah}
          className="ml-auto flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]"
        >
          <Upload className="h-3.5 w-3.5" />
          Unggah Master
        </button>
      )}
    </div>
  )
}
