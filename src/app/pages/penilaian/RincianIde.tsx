import { FileText } from 'lucide-react'
import { labelAspek } from '@/app/data/aspek'
import type { IdeRincian } from '@/app/api/penilaian'
import RichTextView from '@/app/components/ui/RichTextView'

/** Ringkasan ide yang dinilai (dokumentasi dari FR-IDE-001) + target QCDSMPEI. */
export default function RincianIde({
  ide,
  target,
}: {
  ide: IdeRincian
  target: Array<{ aspek: string; target: string }>
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-[#F4F6FC]/70 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono text-xs font-bold text-[#1A284F]">{ide.idea_code}</p>
          <h2 className="mt-0.5 text-sm font-semibold text-slate-800">{ide.judul}</h2>
          <p className="text-[11px] text-slate-500">
            {ide.nama_pengusul} · {ide.departemen} · {ide.unit_usaha}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-600">
          <FileText className="h-3 w-3" />
          {ide.kategori_project ?? 'Kategori belum ditetapkan'}
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-2">
        {ide.scope_area && (
          <div className="rounded-xl bg-white p-2.5 sm:col-span-2">
            <dt className="font-semibold text-slate-500">Scope / area terdampak</dt>
            <dd className="mt-0.5 text-slate-700">
              <RichTextView html={ide.scope_area} />
            </dd>
          </div>
        )}
        <div className="rounded-xl bg-white p-2.5">
          <dt className="font-semibold text-slate-500">Kondisi saat ini</dt>
          <dd className="mt-0.5 text-slate-700">
            <RichTextView html={ide.deskripsi_kondisi} />
          </dd>
        </div>
        <div className="rounded-xl bg-white p-2.5">
          <dt className="font-semibold text-slate-500">Dampak masalah</dt>
          <dd className="mt-0.5 text-slate-700">
            <RichTextView html={ide.dampak_masalah} />
          </dd>
        </div>
        <div className="rounded-xl bg-white p-2.5">
          <dt className="font-semibold text-slate-500">Penyebab akar masalah</dt>
          <dd className="mt-0.5 text-slate-700">
            <RichTextView html={ide.penyebab_akar_masalah} />
          </dd>
        </div>
        <div className="rounded-xl bg-white p-2.5">
          <dt className="font-semibold text-slate-500">Usulan perbaikan</dt>
          <dd className="mt-0.5 text-slate-700">
            <RichTextView html={ide.usulan_perbaikan} />
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {target.map((t) => (
          <span
            key={t.aspek}
            className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] text-slate-600"
            title={t.target}
          >
            <strong className="text-[#1A284F]">{labelAspek(t.aspek)}</strong>: {t.target}
          </span>
        ))}
      </div>
    </div>
  )
}
