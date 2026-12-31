import { Download, RotateCcw, Search } from 'lucide-react'
import DatePickerID from '@/app/components/ui/DatePickerID'
import { AKSI_AUDIT, MODUL_AUDIT } from '@/app/data/demoAudit'

export interface NilaiFilterAudit {
  cari: string
  modul: string
  aksi: string
  dari: string
  sampai: string
}

/** Panel filter Audit Trail — pencarian, modul, aksi, rentang tanggal (DatePickerID PA). */
export default function AuditFilterBar({
  nilai,
  onUbah,
  onReset,
  onEkspor,
  bolehEkspor,
  jumlahTersaring,
  jumlahTotal,
  demo,
  opsiModul = MODUL_AUDIT,
  opsiAksi = AKSI_AUDIT,
}: {
  nilai: NilaiFilterAudit
  onUbah: (patch: Partial<NilaiFilterAudit>) => void
  onReset: () => void
  onEkspor: () => void
  bolehEkspor: boolean
  jumlahTersaring: number
  jumlahTotal: number
  /** true = /api tidak tersedia, tabel memakai data dummy. */
  demo: boolean
  opsiModul?: readonly string[]
  opsiAksi?: readonly string[]
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={nilai.cari}
            onChange={(e) => onUbah({ cari: e.target.value })}
            placeholder="Cari entitas / IDEA CODE / pelaku…"
            className="w-full rounded-xl border border-slate-200 bg-[#f3f3f5] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1A284F] focus:bg-white"
          />
        </div>

        <select
          aria-label="Modul"
          value={nilai.modul}
          onChange={(e) => onUbah({ modul: e.target.value })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#1A284F]"
        >
          <option value="">Semua modul</option>
          {opsiModul.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          aria-label="Aksi"
          value={nilai.aksi}
          onChange={(e) => onUbah({ aksi: e.target.value })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#1A284F]"
        >
          <option value="">Semua aksi</option>
          {opsiAksi.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <DatePickerID
            value={nilai.dari}
            onChange={(iso) => onUbah({ dari: iso })}
            placeholder="Dari"
            size="sm"
          />
          <DatePickerID
            value={nilai.sampai}
            onChange={(iso) => onUbah({ sampai: iso })}
            placeholder="Sampai"
            size="sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          <strong className="tabular-nums text-[#1A284F]">{jumlahTersaring}</strong> dari {jumlahTotal} baris ·{' '}
          {demo ? 'DATA DUMMY (server /api belum aktif)' : 'sumber: audit_trail'}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-[#F4F6FC] hover:text-[#1A284F]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset filter
          </button>
          <button
            type="button"
            onClick={onEkspor}
            disabled={!bolehEkspor}
            title={bolehEkspor ? 'Ekspor CSV (Komite/Administrator — BR-105)' : 'Hanya Komite/Administrator'}
            className="flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b] disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor CSV
          </button>
        </div>
      </div>
    </div>
  )
}
