import type { KriteriaGugur } from '@/app/api/penilaian'
import { cn } from '@/app/utils/cn'

/**
 * Bagian 1 penilaian ideation — 4 kriteria gugur (BR-304).
 * Satu jawaban "Ya" ⇒ ide GUGUR - TIDAK LANJUT SKORING.
 */
export default function GateKriteria({
  kriteria,
  jawaban,
  catatan,
  onJawab,
  onCatatan,
}: {
  kriteria: KriteriaGugur[]
  jawaban: Record<string, boolean | undefined>
  catatan: Record<string, string>
  onJawab: (kode: string, nilai: boolean) => void
  onCatatan: (kode: string, teks: string) => void
}) {
  return (
    <div className="space-y-3">
      {kriteria.map((k) => {
        const nilai = jawaban[k.kode]
        return (
          <div key={k.kode} className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-700">{k.nama}</span>
              <div className="flex items-center gap-1.5" role="group" aria-label={`Jawaban ${k.nama}`}>
                {[true, false].map((opsi) => (
                  <button
                    key={String(opsi)}
                    type="button"
                    onClick={() => onJawab(k.kode, opsi)}
                    aria-pressed={nilai === opsi}
                    className={cn(
                      'rounded-lg px-3 py-1 text-xs font-semibold transition-colors',
                      nilai === opsi
                        ? opsi
                          ? 'bg-[#B84A4A] text-white'
                          : 'bg-[#2E8555] text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-[#F4F6FC]',
                    )}
                  >
                    {opsi ? 'Ya' : 'Tidak'}
                  </button>
                ))}
              </div>
            </div>
            <input
              value={catatan[k.kode] ?? ''}
              onChange={(e) => onCatatan(k.kode, e.target.value)}
              placeholder="Catatan (opsional)"
              className="mt-2 w-full rounded-lg border border-slate-200 bg-[#f3f3f5] px-3 py-1.5 text-xs outline-none focus:border-[#1A284F] focus:bg-white"
            />
          </div>
        )
      })}
    </div>
  )
}
