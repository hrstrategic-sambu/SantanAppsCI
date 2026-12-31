import { Gift } from 'lucide-react'
import type { Hadiah } from '@/app/api/poin'

/**
 * Kartu hadiah di katalog (FR-POIN-007, BR-610). Tombol Tukar nonaktif bila stok habis
 * atau saldo belum cukup; penahanan poin terjadi saat pengajuan (DIAJUKAN).
 */
export default function KartuHadiah({
  hadiah,
  saldo,
  memproses,
  onTukar,
}: {
  hadiah: Hadiah
  saldo: number
  memproses: boolean
  onTukar: (kode: string) => void
}) {
  const stokHabis = Number(hadiah.stok) <= 0
  const kurangSaldo = saldo < Number(hadiah.poin)
  const nonaktif = memproses || stokHabis || kurangSaldo

  return (
    <div className="pa-card-motion flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-bold text-slate-400">{hadiah.kode}</p>
          <h3 className="mt-0.5 text-sm font-semibold text-slate-800">{hadiah.nama}</h3>
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAEFF9] text-[#1E3A6E]">
          <Gift className="h-4 w-4" />
        </span>
      </div>

      {hadiah.keterangan && <p className="mt-1 text-[11px] text-slate-500">{hadiah.keterangan}</p>}

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-slate-500">
        <div>
          <dt>Poin</dt>
          <dd className="text-lg font-extrabold tabular-nums text-[#1A284F]">{hadiah.poin}</dd>
        </div>
        <div>
          <dt>Stok</dt>
          <dd className="text-sm font-semibold tabular-nums text-slate-700">{hadiah.stok}</dd>
        </div>
        <div className="col-span-2">
          <dt>Batas per orang / tahun</dt>
          <dd className="font-semibold text-slate-700">{hadiah.batas_per_orang_tahun ?? 'tidak dibatasi'}</dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={() => onTukar(hadiah.kode)}
        disabled={nonaktif}
        title={stokHabis ? 'Stok habis' : kurangSaldo ? `Saldo kurang (${saldo} < ${hadiah.poin})` : undefined}
        className={
          nonaktif
            ? 'mt-3 cursor-not-allowed rounded-xl bg-slate-200 px-3 py-2 text-xs font-semibold text-slate-500'
            : 'mt-3 rounded-xl bg-[#1A284F] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
        }
      >
        {stokHabis ? 'Stok habis' : kurangSaldo ? `Saldo kurang (${saldo})` : memproses ? 'Memproses…' : 'Tukar poin'}
      </button>
    </div>
  )
}
