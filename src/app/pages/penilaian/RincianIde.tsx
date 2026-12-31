import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Minus, Plus } from 'lucide-react'
import { ASPEK_QCDSMPEI } from '@/app/data/aspek'
import type { IdeRincian } from '@/app/api/penilaian'
import RichTextView from '@/app/components/ui/RichTextView'
import { tanggalDDMMYYYY } from '@/app/pages/penilaian/konstanta'

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-800">{children || '—'}</dd>
    </div>
  )
}

function Rich({ html }: { html: string | null }) {
  return html ? <RichTextView html={html} /> : '—'
}

function Bagian({ judul, terbuka, onToggle, children }: { judul: string; terbuka: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <section className="border-b border-slate-200 last:border-b-0">
      <button type="button" onClick={onToggle} aria-expanded={terbuka} className="flex w-full items-center justify-between px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-600 hover:bg-slate-50">
        {judul}
        {terbuka ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5 text-[#248277]" />}
      </button>
      <AnimatePresence initial={false}>
        {terbuka && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
            <dl className="space-y-3 px-5 pb-5">{children}</dl>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

/** Header ide + data Form Ideation dalam 3 bagian collapsible (Identitas terbuka secara default). */
export default function RincianIde({ ide, target, dokumentasi = [] }: { ide: IdeRincian; target: Array<{ aspek: string; target: string }>; dokumentasi?: string[] }) {
  const [buka, setBuka] = useState<Record<string, boolean>>({ identitas: true, isi: false, target: false })
  const toggle = (k: string) => setBuka((b) => ({ ...b, [k]: !b[k] }))
  const kodeDept = ide.idea_code.split('-')[2] ?? ide.departemen
  const biaya = ide.perkiraan_biaya === null ? '' : `Rp ${new Intl.NumberFormat('id-ID').format(Number(ide.perkiraan_biaya))}`

  return (
    <div className="space-y-4">
      <header className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <p className="text-xs uppercase text-slate-500">{ide.idea_code} · {kodeDept} · {ide.divisi}</p>
        <h2 className="mt-1 text-lg font-bold text-[#17294f]">{ide.judul}</h2>
        <p className="mt-2 text-xs text-slate-500">Pengusul: {ide.nama_pengusul} · Masuk {tanggalDDMMYYYY(ide.dikirim_pada)}</p>
      </header>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <Bagian judul="Identitas" terbuka={buka.identitas} onToggle={() => toggle('identitas')}>
          <Item label="Judul">{ide.judul}</Item>
          <Item label="Pengusul">{ide.nama_pengusul}</Item>
          <Item label="Penasihat proyek">—</Item>
          <Item label="Scope area"><Rich html={ide.scope_area} /></Item>
          <Item label="Tanggal masuk">{tanggalDDMMYYYY(ide.dikirim_pada)}</Item>
        </Bagian>
        <Bagian judul="Isi ide" terbuka={buka.isi} onToggle={() => toggle('isi')}>
          <Item label="Kondisi saat ini"><Rich html={ide.deskripsi_kondisi} /></Item>
          <Item label="Dampak masalah"><Rich html={ide.dampak_masalah} /></Item>
          <Item label="Akar masalah"><Rich html={ide.penyebab_akar_masalah} /></Item>
          <Item label="Usulan perbaikan"><Rich html={ide.usulan_perbaikan} /></Item>
          <Item label="Dokumentasi (berkas)">{dokumentasi.length ? dokumentasi.join(', ') : '—'}</Item>
          <Item label="Perkiraan biaya">{biaya}</Item>
        </Bagian>
        <Bagian judul="Target setelah perbaikan" terbuka={buka.target} onToggle={() => toggle('target')}>
          {ASPEK_QCDSMPEI.map((a) => (
            <Item key={a.kode} label={a.label}>{target.find((t) => t.aspek === a.kode)?.target}</Item>
          ))}
        </Bagian>
      </div>
    </div>
  )
}
