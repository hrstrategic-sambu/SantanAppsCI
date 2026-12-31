import type { KriteriaCharter } from '@/app/api/charter'

/** Daftar 5 pilar charter dengan tombol skor 1–5 (BR-403, ramah keyboard). */
export default function SkorPilar({
  kriteria,
  skor,
  onSkor,
}: {
  kriteria: KriteriaCharter[]
  skor: Record<string, number | undefined>
  onSkor: (kode: string, nilai: number) => void
}) {
  return (
    <div className="space-y-2">
      {kriteria.map((k) => (
        <div
          key={k.kode}
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-700">{k.nama}</p>
            <p className="text-[10px] text-slate-500">Bobot {Math.round(Number(k.bobot) * 100)}%</p>
          </div>
          <div className="flex items-center gap-1" role="group" aria-label={`Skor ${k.nama} (1–5)`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onSkor(k.kode, n)}
                aria-pressed={skor[k.kode] === n}
                className={
                  skor[k.kode] === n
                    ? 'h-8 w-8 rounded-lg bg-[#1A284F] text-xs font-bold text-white'
                    : 'h-8 w-8 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 transition-colors hover:bg-[#F4F6FC]'
                }
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
