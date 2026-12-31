import { ASPEK_QCDSMPEI } from '@/app/data/aspek'
import type { FormIdeasi } from '@/app/pages/ideation/useFormIdeasi'

const PLACEHOLDER_TARGET: Record<string, string> = {
  Q: 'mis. turunkan defect dari 2% menjadi 0,5%',
  C: 'mis. hemat biaya operasional Rp 5.000.000/bulan',
  D: 'mis. percepat lead time dari 3 hari menjadi 1 hari',
  S: 'mis. hilangkan potensi kecelakaan kerja (0 incident)',
  M: 'mis. tingkatkan kepuasan/kenyamanan kerja tim',
  P: 'mis. tingkatkan output produksi dari 100 menjadi 120 unit/jam',
  E: 'mis. kurangi limbah atau konsumsi energi 10%',
  I: 'mis. selaraskan SOP dengan standar mutu perusahaan',
}

/** Langkah 3 — target per aspek QCDSMPEI (minimal 1 aspek terisi, BR-301). */
export default function LangkahTarget({
  form,
  ubahTarget,
}: {
  form: FormIdeasi
  ubahTarget: (aspek: string, target: string) => void
}) {
  const terisi = Object.values(form.target).filter((v) => v.trim().length > 0).length

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-slate-500">
        Pilih minimal <strong>1 aspek QCDSMPEI</strong> dan isi targetnya ({terisi} aspek terisi).
      </p>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {ASPEK_QCDSMPEI.map((a) => (
          <div key={a.kode} className="rounded-xl border border-slate-200 bg-white p-2.5">
            <label
              htmlFor={`target-${a.kode}`}
              className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700"
            >
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: a.warna }} />
              {a.label}
            </label>
            <input
              id={`target-${a.kode}`}
              value={form.target[a.kode] ?? ''}
              onChange={(e) => ubahTarget(a.kode, e.target.value)}
              placeholder={PLACEHOLDER_TARGET[a.kode] ?? `mis. target perbaikan untuk ${a.label}`}
              className="w-full rounded-lg border border-slate-200 bg-[#f3f3f5] px-3 py-1.5 text-xs outline-none focus:border-[#1A284F] focus:bg-white"
            />
          </div>
        ))}
      </div>
    </div>
  )
}
