import type { KriteriaGugur } from '@/app/api/penilaian'
import { PERTANYAAN_GUGUR } from '@/app/pages/penilaian/konstanta'
import { cn } from '@/app/utils/cn'

/** Bagian I — kriteria gugur (BR-304). Satu jawaban "Ya" menghentikan skoring. */
export default function GateKriteria({ kriteria, jawaban, catatan, onJawab, onCatatan }: {
  kriteria: KriteriaGugur[]
  jawaban: Record<string, boolean | undefined>
  catatan: Record<string, string>
  onJawab: (kode: string, nilai: boolean) => void
  onCatatan: (kode: string, teks: string) => void
}) {
  return (
    <div className="divide-y divide-slate-200">
      {kriteria.map((k, i) => (
        <div key={k.kode} className="py-4 first:pt-0">
          <p className="text-sm font-bold text-slate-800">{i + 1}. {k.nama}</p>
          <p className="mt-1 text-xs text-slate-500">{PERTANYAAN_GUGUR[k.kode] ?? 'Apakah ide memenuhi kriteria gugur ini?'}</p>
          <div className="mt-3 inline-flex overflow-hidden rounded-lg border border-slate-200" role="group" aria-label={`Jawaban ${k.nama}`}>
            {[true, false].map((opsi) => (
              <button key={String(opsi)} type="button" onClick={() => onJawab(k.kode, opsi)} aria-pressed={jawaban[k.kode] === opsi} className={cn('w-[60px] py-2 text-xs font-bold transition-colors', jawaban[k.kode] === opsi ? 'bg-[#1E376D] text-white' : 'bg-white text-slate-700 hover:bg-slate-50')}>
                {opsi ? 'Ya' : 'Tidak'}
              </button>
            ))}
          </div>
          <textarea value={catatan[k.kode] ?? ''} onChange={(e) => onCatatan(k.kode, e.target.value)} placeholder="Catatan reviewer (opsional)" rows={2} className="mt-3 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#1E376D] focus:bg-white" />
        </div>
      ))}
    </div>
  )
}
