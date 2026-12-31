import { ASPEK_SKOR } from '@/app/pages/penilaian/konstanta'
import type { KriteriaSkor } from '@/app/api/penilaian'

/**
 * Bagian 2 penilaian ideation — skoring 3 aspek 1–5 (bobot 30/30/40, BR-305).
 * `bobot` dari server (master_kriteria_skor) hanya untuk label; perhitungan NILAI dihitung
 * pada wadah memakai bobot yang sama.
 */
export default function SkorAspek({
  kriteria,
  skor,
  catatan,
  onSkor,
  onCatatan,
}: {
  kriteria: KriteriaSkor[]
  skor: Record<string, number | undefined>
  catatan: Record<string, string>
  onSkor: (kode: string, nilai: number) => void
  onCatatan: (kode: string, teks: string) => void
}) {
  const kunciCatatan = (kode: string): string => ASPEK_SKOR[kode]?.catatan ?? ''

  return (
    <div className="space-y-3">
      {kriteria.map((k) => {
        const nilai = skor[k.kode]
        return (
          <div key={k.kode} className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-700">{k.nama}</p>
                <p className="text-[11px] text-slate-500">Bobot {Math.round(Number(k.bobot) * 100)}%</p>
              </div>
              <div className="flex items-center gap-1" role="group" aria-label={`Skor ${k.nama} (1–5)`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onSkor(k.kode, n)}
                    aria-pressed={nilai === n}
                    className={
                      nilai === n
                        ? 'h-8 w-8 rounded-lg bg-[#1A284F] text-xs font-bold text-white'
                        : 'h-8 w-8 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 transition-colors hover:bg-[#F4F6FC]'
                    }
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <input
              value={catatan[kunciCatatan(k.kode)] ?? catatan[k.kode] ?? ''}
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
