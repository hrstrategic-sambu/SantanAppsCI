import { Save } from 'lucide-react'
import type { CharterData } from '@/app/api/charter'
import { useFormCharter } from '@/app/pages/charter/useFormCharter'

const kelasLabel = 'mb-1 block text-xs font-semibold text-slate-600'
const kelasInput =
  'w-full rounded-xl border border-slate-200 bg-[#f3f3f5] px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#1A284F] focus:bg-white'
const kelasArea = `${kelasInput} min-h-[72px] resize-y`

/**
 * Form Project Charter (FR-CHT-001, PR-501): 5 kolom wajib BR-402 → kosong ⇒ E-CHT-001;
 * simpan ulang menaikkan `versi` (revisi). Induk memberi `key` agar state ikut segar.
 */
export default function FormCharter({
  ideaCode,
  charter,
  onTersimpan,
}: {
  ideaCode: string
  charter: CharterData | null
  onTersimpan: () => void
}) {
  const f = useFormCharter(ideaCode, charter, onTersimpan)

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="bc" className={kelasLabel}>
            Business Case <span className="text-[#B84A4A]">*</span>
          </label>
          <textarea id="bc" value={f.businessCase} onChange={(e) => f.setBusinessCase(e.target.value)} className={kelasArea} />
        </div>
        <div>
          <label htmlFor="pm" className={kelasLabel}>
            Peluang / Masalah <span className="text-[#B84A4A]">*</span>
          </label>
          <textarea id="pm" value={f.peluang} onChange={(e) => f.setPeluang(e.target.value)} className={kelasArea} />
        </div>
        <div>
          <label htmlFor="gs" className={kelasLabel}>
            Goal Statement (Sasaran) <span className="text-[#B84A4A]">*</span>
          </label>
          <textarea id="gs" value={f.goal} onChange={(e) => f.setGoal(e.target.value)} className={kelasArea} />
        </div>
        <div>
          <label htmlFor="ps" className={kelasLabel}>
            Project Scope <span className="text-[#B84A4A]">*</span>
          </label>
          <textarea id="ps" value={f.scope} onChange={(e) => f.setScope(e.target.value)} className={kelasArea} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="tm" className={kelasLabel}>
            Target Mulai
          </label>
          <input id="tm" type="date" value={f.targetMulai} onChange={(e) => f.setTargetMulai(e.target.value)} className={kelasInput} />
        </div>
        <div>
          <label htmlFor="ts" className={kelasLabel}>
            Target Selesai <span className="text-[#B84A4A]">*</span>
          </label>
          <input id="ts" type="date" value={f.targetSelesai} onChange={(e) => f.setTargetSelesai(e.target.value)} className={kelasInput} />
        </div>
        <div>
          <label htmlFor="ms" className={kelasLabel}>
            Milestone / tahapan
          </label>
          <input id="ms" value={f.milestone} onChange={(e) => f.setMilestone(e.target.value)} placeholder="mis. DMAIC 5 tahap" className={kelasInput} />
        </div>
      </div>

      <div>
        <label htmlFor="lp" className={kelasLabel}>
          Link presentasi (opsional)
        </label>
        <input id="lp" value={f.linkPresentasi} onChange={(e) => f.setLinkPresentasi(e.target.value)} placeholder="https://…" className={kelasInput} />
      </div>

      {f.galat && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">{f.galat}</div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void f.kirim()}
          disabled={f.memproses}
          className={
            f.memproses
              ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white opacity-60'
              : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
          }
        >
          <Save className="h-3.5 w-3.5" />
          {f.memproses ? 'Menyimpan…' : charter ? 'Simpan Revisi (versi naik)' : 'Simpan Charter'}
        </button>
      </div>
    </div>
  )
}
