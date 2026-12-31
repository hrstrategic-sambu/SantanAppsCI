import { CheckCircle2, XCircle } from 'lucide-react'
import type { GerbangTim } from '@/app/api/implementasi'
import { PERAN_TIM } from '@/app/pages/implementasi/konstanta'

/** Ringkasan gerbang tim (FR-IMP-004, BR-316): status lengkap + komposisi per peran. */
export default function TimGerbang({ gerbang }: { gerbang: GerbangTim }) {
  return (
    <div className="space-y-2">
      <div
        className={
          gerbang.lengkap
            ? 'flex items-start gap-2 rounded-xl border border-[#BBE0CE] bg-[#E6F4EE]/70 px-3 py-2 text-[11px] text-[#1E5C3A]'
            : 'flex items-start gap-2 rounded-xl border border-[#F2DCD2] bg-[#FBECE5]/60 px-3 py-2 text-[11px] text-[#8A3B22]'
        }
      >
        {gerbang.lengkap ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
        )}
        <div>
          <p className="font-semibold">Gerbang tim {gerbang.lengkap ? 'terpenuhi' : 'belum terpenuhi'}</p>
          <p>
            Inti (KETUA+ANGGOTA) {gerbang.inti} / batas {gerbang.batasMin}–{gerbang.batasMaks}
          </p>
          {!gerbang.lengkap && gerbang.alasan.length > 0 && (
            <ul className="mt-1 list-disc pl-4">
              {gerbang.alasan.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PERAN_TIM.map((p) => (
          <span
            key={p.kode}
            className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] text-slate-600"
          >
            {p.label}: <strong className="text-[#1A284F]">{gerbang.jumlah[p.kode] ?? 0}</strong>/{p.maks}
          </span>
        ))}
      </div>
    </div>
  )
}
