import { Lightbulb } from 'lucide-react'
import { useLang } from '@/app/context/LangContext'
import { cn } from '@/app/utils/cn'
import LangkahIsi from '@/app/pages/ideation/LangkahIsi'
import IdeasiSukses from '@/app/pages/ideation/IdeasiSukses'
import { useFormIdeasi } from '@/app/pages/ideation/useFormIdeasi'

const LANGKAH = ['Identitas', 'Masalah', 'Usulan', 'Target']

/**
 * Form Ideation 4 langkah (FR-001, FR-IDE-001, PR-301):
 * 1 identitas → 2 masalah → 3 usulan → 4 target QCDSMPEI → `POST /api/ide` → IDEA CODE.
 * Draft per langkah (FR-IDE-003 / `ide_draft`) belum diaktifkan.
 */
export default function IdeationFormPage() {
  const { t } = useLang()
  const f = useFormIdeasi()

  if (f.hasil) {
    return <IdeasiSukses hasil={f.hasil} onMulaiLagi={f.mulaiLagi} />
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <Lightbulb className="h-5 w-5" />
          {t('nav.ideation.form')}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Empat langkah singkat: identitas, masalah, usulan, lalu target QCDSMPEI. Kolom bertanda{' '}
          <span className="text-[#B84A4A]">*</span> wajib diisi.
        </p>
      </div>

      {/* Indikator langkah */}
      <ol className="flex flex-wrap items-center gap-2" aria-label="Langkah form">
        {LANGKAH.map((nama, i) => {
          const nomor = i + 1
          const aktif = nomor === f.langkah
          const selesai = nomor < f.langkah
          return (
            <li key={nama} className="flex items-center gap-2">
              <span
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold',
                  aktif ? 'bg-[#1A284F] text-white' : selesai ? 'bg-[#E6F4EE] text-[#1E5C3A]' : 'bg-slate-100 text-slate-500',
                )}
              >
                {nomor}
              </span>
              <span className={cn('text-xs font-semibold', aktif ? 'text-[#1A284F]' : 'text-slate-500')}>{nama}</span>
              {nomor < 4 && <span className="mx-1 h-px w-6 bg-slate-200" aria-hidden="true" />}
            </li>
          )
        })}
      </ol>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-bold text-[#1A284F]">
          Langkah {f.langkah} — {LANGKAH[f.langkah - 1]}
        </h2>

        <LangkahIsi langkah={f.langkah} form={f.form} ubah={f.ubah} ubahTarget={f.ubahTarget} />

        {f.galat && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">
            {f.galat}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={f.kembali}
            disabled={f.langkah === 1 || f.memproses}
            className={cn(
              'rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold transition-colors',
              f.langkah === 1 || f.memproses
                ? 'cursor-not-allowed text-slate-300'
                : 'text-slate-600 hover:bg-[#F4F6FC] hover:text-[#1A284F]',
            )}
          >
            ← Kembali
          </button>

          {f.langkah < 4 ? (
            <button
              type="button"
              onClick={f.lanjut}
              className="rounded-xl bg-[#1A284F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]"
            >
              Lanjut →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void f.kirim()}
              disabled={f.memproses}
              className={cn(
                'rounded-xl bg-[#1A284F] px-4 py-2 text-xs font-semibold text-white transition-colors',
                f.memproses ? 'cursor-not-allowed opacity-60' : 'hover:bg-[#131d3b]',
              )}
            >
              {f.memproses ? 'Mengirim…' : 'Kirim Ide'}
            </button>
          )}
        </div>
      </div>

      <p className="text-[11px] text-slate-500">
        Setelah dikirim, ide memperoleh IDEA CODE dan masuk penilaian PIC departemen (gate + skoring 30/30/40). NILAI ≥
        65 otomatis masuk antrean implementasi (BR-309).
      </p>
    </div>
  )
}
