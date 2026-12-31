import { UserCheck } from 'lucide-react'
import type { FormIdeasi } from '@/app/pages/ideation/useFormIdeasi'
import LangkahTarget from '@/app/pages/ideation/LangkahTarget'

const kelasLabel = 'mb-1.5 block text-sm font-medium text-slate-700'
const kelasInput =
  'w-full rounded-xl border border-slate-200 bg-[#f3f3f5] px-4 py-2.5 text-sm text-slate-800 outline-none transition-colors focus:border-[#1A284F] focus:bg-white'
const kelasArea = `${kelasInput} min-h-[88px] resize-y`

/** Isi Form Ideation per langkah: 1 identitas · 2 masalah · 3 usulan · 4 target QCDSMPEI. */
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
          <label htmlFor="nik" className={kelasLabel}>
            ID Karyawan (NIK)
          </label>
          <input id="nik" value={form.nik} readOnly className={`${kelasInput} cursor-not-allowed font-mono`} />
          <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500">
            <UserCheck className="h-3.5 w-3.5 text-[#248277]" />
            NIK mengikuti pengguna yang masuk; nama, unit, divisi, dan departemen diisi otomatis dari master karyawan
            (BR-206).
          </p>
        </div>
        <p className="rounded-xl border border-slate-200 bg-[#F4F6FC] px-3.5 py-2.5 text-[11px] text-slate-600">
          Bila data master Anda belum sesuai, hubungi Administrator untuk memperbarui Master Karyawan — sistem selalu
          memakai nilai master (FR-MK-005).
        </p>
      </div>
    )
  }

  if (langkah === 2) {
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
          <input
            id="scope_area"
            value={form.scope_area}
            onChange={(e) => ubah({ scope_area: e.target.value })}
            placeholder="mis. Line 2 Fill & Pack"
            className={kelasInput}
          />
        </div>
        <div>
          <label htmlFor="deskripsi" className={kelasLabel}>
            Deskripsi kondisi saat ini <span className="text-[#B84A4A]">*</span>
          </label>
          <textarea
            id="deskripsi"
            value={form.deskripsi_kondisi}
            onChange={(e) => ubah({ deskripsi_kondisi: e.target.value })}
            placeholder="Apa yang terjadi saat ini? Sertakan data/fakta bila ada."
            className={kelasArea}
          />
        </div>
        <div>
          <label htmlFor="dampak" className={kelasLabel}>
            Dampak masalah <span className="text-[#B84A4A]">*</span>
          </label>
          <textarea
            id="dampak"
            value={form.dampak_masalah}
            onChange={(e) => ubah({ dampak_masalah: e.target.value })}
            placeholder="Dampak terhadap kualitas, biaya, waktu, keselamatan, dsb."
            className={kelasArea}
          />
          <p className="mt-1.5 text-[11px] text-slate-500">
            Lampiran dokumentasi (≤ 5 MB: png/jpeg/webp/pdf) belum aktif di form ini — menyusul bersama unggah bucket
            <code> santan-lampiran</code>.
          </p>
        </div>
      </div>
    )
  }

  if (langkah === 3) {
    return (
      <div className="space-y-4">
        <div>
          <label htmlFor="penyebab" className={kelasLabel}>
            Penyebab akar masalah <span className="text-[#B84A4A]">*</span>
          </label>
          <textarea
            id="penyebab"
            value={form.penyebab_akar_masalah}
            onChange={(e) => ubah({ penyebab_akar_masalah: e.target.value })}
            placeholder="Analisis akar masalah (5 Why / fishbone / data)"
            className={kelasArea}
          />
        </div>
        <div>
          <label htmlFor="usulan" className={kelasLabel}>
            Usulan perbaikan <span className="text-[#B84A4A]">*</span>
          </label>
          <textarea
            id="usulan"
            value={form.usulan_perbaikan}
            onChange={(e) => ubah({ usulan_perbaikan: e.target.value })}
            placeholder="Perbaikan konkret yang diusulkan"
            className={kelasArea}
          />
        </div>
        <div>
          <label htmlFor="biaya" className={kelasLabel}>
            Perkiraan biaya (Rp)
          </label>
          <input
            id="biaya"
            inputMode="numeric"
            value={form.perkiraan_biaya}
            onChange={(e) => ubah({ perkiraan_biaya: e.target.value.replace(/[^\d.]/g, '') })}
            placeholder="0 bila tanpa biaya"
            className={kelasInput}
          />
        </div>
      </div>
    )
  }

  return <LangkahTarget form={form} ubahTarget={ubahTarget} />
}
