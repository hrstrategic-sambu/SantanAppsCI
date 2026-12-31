import { PENYEBAB } from '@/app/pages/implementasi/konstanta'

export interface LlForm {
  penyebab: string
  uraian: string
  pelajaran: string
  rekomendasi: string
  link: string
}

export const LL_AWAL: LlForm = { penyebab: '', uraian: '', pelajaran: '', rekomendasi: '', link: '' }

const kelasInput =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#1A284F]'
const kelasArea = `${kelasInput} min-h-[60px] resize-y`

/** Bagian Lesson Learned untuk transisi DITUTUP (BR-314) — dikendalikan induk (FormTransisi). */
export default function BagianLessonLearned({
  nilai,
  onUbah,
}: {
  nilai: LlForm
  onUbah: (patch: Partial<LlForm>) => void
}) {
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-[#F4F6FC]/70 p-3">
      <p className="text-[11px] font-semibold text-[#1A284F]">Lesson Learned (wajib, BR-314)</p>
      <select
        aria-label="Penyebab penutupan"
        value={nilai.penyebab}
        onChange={(e) => onUbah({ penyebab: e.target.value })}
        className={kelasInput}
      >
        <option value="">— pilih penyebab penutupan —</option>
        {PENYEBAB.map((p) => (
          <option key={p.kode} value={p.kode}>
            {p.label}
          </option>
        ))}
      </select>
      <textarea
        value={nilai.uraian}
        onChange={(e) => onUbah({ uraian: e.target.value })}
        placeholder="Uraian kejadian"
        className={kelasArea}
      />
      <textarea
        value={nilai.pelajaran}
        onChange={(e) => onUbah({ pelajaran: e.target.value })}
        placeholder="Pelajaran yang dipetik"
        className={kelasArea}
      />
      <textarea
        value={nilai.rekomendasi}
        onChange={(e) => onUbah({ rekomendasi: e.target.value })}
        placeholder="Rekomendasi"
        className={kelasArea}
      />
      <input
        value={nilai.link}
        onChange={(e) => onUbah({ link: e.target.value })}
        placeholder="Link dokumen (opsional)"
        className={kelasInput}
      />
    </div>
  )
}
