import type { FormIdeasi } from '@/app/pages/ideation/useFormIdeasi'
import LangkahTarget from '@/app/pages/ideation/LangkahTarget'
import RichTextEditor from '@/app/pages/ideation/RichTextEditor'
import LampiranUpload from '@/app/pages/ideation/LampiranUpload'

const kelasLabel = 'mb-1.5 block text-sm font-medium text-slate-700'
const kelasInput =
  'w-full rounded-xl border border-slate-200 bg-[#f3f3f5] px-4 py-2.5 text-sm text-slate-800 outline-none transition-colors focus:border-[#1A284F] focus:bg-white'

function formatRibuan(nilai: string): string {
  const digit = nilai.replace(/\D/g, '')
  if (!digit) return ''
  return Number(digit).toLocaleString('id-ID')
}

/** Isi Form Ideation per langkah: 1 masalah · 2 usulan · 3 target QCDSMPEI. */
export default function LangkahIsi({
  langkah,
  form,
  ubah,
  ubahTarget,
}: {
  langkah: number
  form: FormIdeasi
  ubah: (patch: Partial<FormIdeasi>) => void
  ubahTarget: (aspek: string, target: string) => void
}) {
  if (langkah === 1) {
    return (
      <div className="space-y-4">
        <div>
          <label htmlFor="judul" className={kelasLabel}>
            Judul ide <span className="text-[#B84A4A]">*</span>
          </label>
          <input
            id="judul"
            value={form.judul}
            onChange={(e) => ubah({ judul: e.target.value })}
            placeholder="Ringkasan singkat perbaikan yang diusulkan"
            className={kelasInput}
          />
        </div>
        <div>
          <label htmlFor="scope_area" className={kelasLabel}>
            Scope / area terdampak
          </label>
          <RichTextEditor
            id="scope_area"
            value={form.scope_area}
            onChange={(html) => ubah({ scope_area: html })}
            placeholder="mis. Line 2 Fill & Pack"
          />
        </div>
        <div>
          <label htmlFor="deskripsi" className={kelasLabel}>
            Deskripsi kondisi saat ini <span className="text-[#B84A4A]">*</span>
          </label>
          <RichTextEditor
            id="deskripsi"
            value={form.deskripsi_kondisi}
            onChange={(html) => ubah({ deskripsi_kondisi: html })}
            placeholder="Apa yang terjadi saat ini? Sertakan data/fakta bila ada."
          />
        </div>
        <div>
          <label htmlFor="dampak" className={kelasLabel}>
            Dampak masalah <span className="text-[#B84A4A]">*</span>
          </label>
          <RichTextEditor
            id="dampak"
            value={form.dampak_masalah}
            onChange={(html) => ubah({ dampak_masalah: html })}
            placeholder="Dampak terhadap kualitas, biaya, waktu, keselamatan, dsb."
          />
        </div>
        <LampiranUpload
          items={form.lampiran}
          onChange={(lampiran) => ubah({ lampiran })}
        />
      </div>
    )
  }

  if (langkah === 2) {
    return (
      <div className="space-y-4">
        <div>
          <label htmlFor="penyebab" className={kelasLabel}>
            Penyebab akar masalah <span className="text-[#B84A4A]">*</span>
          </label>
          <RichTextEditor
            id="penyebab"
            value={form.penyebab_akar_masalah}
            onChange={(html) => ubah({ penyebab_akar_masalah: html })}
            placeholder="Analisis akar masalah (5 Why / fishbone / data)"
          />
        </div>
        <div>
          <label htmlFor="usulan" className={kelasLabel}>
            Usulan perbaikan <span className="text-[#B84A4A]">*</span>
          </label>
          <RichTextEditor
            id="usulan"
            value={form.usulan_perbaikan}
            onChange={(html) => ubah({ usulan_perbaikan: html })}
            placeholder="Perbaikan konkret yang diusulkan"
          />
        </div>
        <div>
          <label htmlFor="biaya" className={kelasLabel}>
            Perkiraan biaya (Rp)
          </label>
          <input
            id="biaya"
            inputMode="numeric"
            value={formatRibuan(form.perkiraan_biaya)}
            onChange={(e) => ubah({ perkiraan_biaya: e.target.value.replace(/\D/g, '') })}
            placeholder="0 bila tanpa biaya"
            className={kelasInput}
          />
        </div>
      </div>
    )
  }

  return <LangkahTarget form={form} ubahTarget={ubahTarget} />
}
