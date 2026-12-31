import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import type { HasilNilai } from '@/app/api/penilaian'

/** Panel hasil setelah penilaian ide tersimpan (FR-IDE-005). */
export default function HasilPenilaian({ hasil, onKembali }: { hasil: HasilNilai; onKembali: () => void }) {
  return (
    <div className="pa-card-motion rounded-2xl border border-[#BBE0CE] bg-[#E6F4EE]/60 p-6">
      <CheckCircle2 className="h-8 w-8 text-[#2E8555]" />
      <h2 className="mt-2 text-lg font-semibold text-[#1A284F]">Penilaian tersimpan — {hasil.idea_code}</h2>
      <p className="mt-1 text-sm text-slate-700">
        Hasil tahap 1: <strong>{hasil.hasil_tahap_1}</strong>
        {hasil.nilai !== null && (
          <>
            {' '}
            · NILAI <strong className="tabular-nums">{hasil.nilai}</strong>
          </>
        )}{' '}
        · Rekomendasi <strong>{hasil.status_rekomendasi}</strong>
        {hasil.kategori_project ? ` · Kategori ${hasil.kategori_project}` : ''}
        {hasil.status_tindak_lanjut ? ` · Status ${hasil.status_tindak_lanjut}` : ''}
      </p>
      <button
        type="button"
        onClick={onKembali}
        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Kembali ke antrean
      </button>
    </div>
  )
}
