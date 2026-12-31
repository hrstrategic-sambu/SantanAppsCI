import type { BarisIdeSaya } from '@/app/api/ide'
import { cn } from '@/app/utils/cn'

const LABEL_STATUS: Record<string, string> = {
  ANTRIAN: 'ANTRIAN',
  PERSIAPAN_PERSETUJUAN: 'PERSIAPAN & PERSETUJUAN',
  DIJALANKAN: 'DIJALANKAN',
  SELESAI: 'SELESAI',
  DITUNDA: 'DITUNDA',
  DITUTUP: 'DITUTUP',
}

const KELAS_STATUS: Record<string, string> = {
  ANTRIAN: 'bg-[#FDF3E6] text-[#8A5A17]',
  PERSIAPAN_PERSETUJUAN: 'bg-[#EAEFF9] text-[#1E3A6E]',
  DIJALANKAN: 'bg-[#E4F4F6] text-[#175A66]',
  SELESAI: 'bg-[#E6F4EE] text-[#1E5C3A]',
  DITUNDA: 'bg-[#FDF3E6] text-[#8A5A17]',
  DITUTUP: 'bg-[#ECEFF8] text-slate-600',
}

function tanggal(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}

/** Tabel daftar ide milik pengguna (GET /api/ide). */
export default function IdeSayaTable({ baris }: { baris: BarisIdeSaya[] }) {
  return (
    <div className="pa-dual-scroll-bottom overflow-x-auto">
      <table className="w-full min-w-[860px] border-collapse text-left text-sm">
        <thead className="bg-[#F4F6FC] text-[11px] font-bold uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-3 py-2.5">IDEA CODE</th>
            <th className="px-3 py-2.5">Judul</th>
            <th className="px-3 py-2.5">Kategori</th>
            <th className="px-3 py-2.5">Status</th>
            <th className="px-3 py-2.5">Dikirim</th>
            <th className="px-3 py-2.5">Diperbarui</th>
          </tr>
        </thead>
        <tbody>
          {baris.map((b, i) => (
            <tr key={b.idea_code} className={i % 2 ? 'bg-[#F4F6FC]/60' : 'bg-white'}>
              <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] font-semibold text-[#1A284F]">
                {b.idea_code}
              </td>
              <td className="max-w-[320px] truncate px-3 py-2 text-xs text-slate-700" title={b.judul}>
                {b.judul}
              </td>
              <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{b.kategori_project ?? '—'}</td>
              <td className="whitespace-nowrap px-3 py-2">
                {b.status ? (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                      KELAS_STATUS[b.status] ?? 'bg-slate-100 text-slate-600',
                    )}
                  >
                    {LABEL_STATUS[b.status] ?? b.status}
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    MENUNGGU PENILAIAN
                  </span>
                )}
              </td>
              <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-500">{tanggal(b.dikirim_pada)}</td>
              <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-500">{tanggal(b.diperbarui_pada)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
