import { ChevronRight } from 'lucide-react'
import type { KriteriaSkor } from '@/app/api/penilaian'
import { ASPEK_SKOR, INFO_SKOR } from '@/app/pages/penilaian/konstanta'
import { cn } from '@/app/utils/cn'

/** Bagian II — skoring 3 aspek 1–5 dengan bobot dari master kriteria (BR-305). */
export default function SkorAspek({ kriteria, skor, catatan, onSkor, onCatatan }: {
  kriteria: KriteriaSkor[]
  skor: Record<string, number | undefined>
  catatan: Record<string, string>
  onSkor: (kode: string, nilai: number) => void
  onCatatan: (kode: string, teks: string) => void
}) {
  return (
    <div className="divide-y divide-slate-200">
      {kriteria.map((k) => {
        const info = INFO_SKOR[k.kode]
        return (
          <div key={k.kode} className="py-4 first:pt-0">
            <p className="text-sm font-bold text-slate-800">
              {info?.judul ?? k.nama} <span className="ml-1 text-[11px] font-medium text-slate-500">bobot {Math.round(Number(k.bobot) * 100)}%</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">{info?.pertanyaan}</p>
            {info && (
              <details className="group mt-3 text-xs">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 font-bold text-[#1E376D]">
                  <ChevronRight className="h-3 w-3 fill-current transition-transform group-open:rotate-90" />
                  Lihat panduan skor
                </summary>
                <ul className="mt-2 space-y-1 rounded-xl bg-[#F4F6FC] px-3 py-2.5 leading-relaxed text-slate-700">
                  {info.panduan.map((p, i) => (
                    <li key={p}>• Skor {i + 1}: {p}</li>
                  ))}
                </ul>
              </details>
            )}
            <div className="mt-3 inline-flex overflow-hidden rounded-lg border border-slate-200" role="group" aria-label={`Skor ${k.nama}`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => onSkor(k.kode, n)} aria-pressed={skor[k.kode] === n} className={cn('h-8 w-10 border-r border-slate-200 text-xs font-bold last:border-r-0 transition-colors', skor[k.kode] === n ? 'bg-[#1E376D] text-white' : 'bg-white text-slate-700 hover:bg-slate-50')}>{n}</button>
              ))}
            </div>
            <textarea value={catatan[ASPEK_SKOR[k.kode]?.catatan ?? k.kode] ?? ''} onChange={(e) => onCatatan(k.kode, e.target.value)} placeholder="Catatan (opsional)" rows={2} className="mt-3 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#1E376D] focus:bg-white" />
          </div>
        )
      })}
    </div>
  )
}
