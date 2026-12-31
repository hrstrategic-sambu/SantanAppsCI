import type { BarisBuku } from '@/app/api/poin'
import { KELAS_TAHAP, tanggalPendek } from '@/app/pages/poin/konstanta'
import { labelPeranTim } from '@/app/pages/implementasi/konstanta'

/** Tabel buku poin append-only (FR-POIN-002): poin positif hijau, koreksi negatif merah. */
export default function BukuTable({ baris }: { baris: BarisBuku[] }) {
  return (
    <div className="pa-dual-scroll-bottom overflow-x-auto">
      <table className="w-full min-w-[980px] border-collapse text-left text-sm">
        <thead className="bg-[#F4F6FC] text-[11px] font-bold uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-3 py-2.5">Tanggal</th>
            <th className="px-3 py-2.5">Tahap</th>
            <th className="px-3 py-2.5">Jenis</th>
            <th className="px-3 py-2.5 text-right">Poin</th>
            <th className="px-3 py-2.5">Sumber / peran</th>
            <th className="px-3 py-2.5">Keterangan</th>
            <th className="px-3 py-2.5">Dicatat oleh</th>
          </tr>
        </thead>
        <tbody>
          {baris.map((b, i) => (
            <tr key={b.id} className={i % 2 ? 'bg-[#F4F6FC]/60' : 'bg-white'}>
              <td className="whitespace-nowrap px-3 py-2 text-xs tabular-nums text-slate-500">{tanggalPendek(b.tanggal)}</td>
              <td className="whitespace-nowrap px-3 py-2">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${KELAS_TAHAP[b.tahap] ?? 'bg-slate-100 text-slate-600'}`}>
                  {b.tahap}
                </span>
              </td>
              <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{b.jenis}</td>
              <td
                className={`whitespace-nowrap px-3 py-2 text-right text-xs font-bold tabular-nums ${
                  b.poin >= 0 ? 'text-[#1E5C3A]' : 'text-[#B84A4A]'
                }`}
              >
                {b.poin >= 0 ? '+' : ''}
                {b.poin}
              </td>
              <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">
                {b.sumber ?? '—'}
                {b.peran ? ` · ${labelPeranTim(b.peran)}` : ''}
                {b.kategori ? ` · ${b.kategori}` : ''}
              </td>
              <td className="max-w-[280px] truncate px-3 py-2 text-xs text-slate-600" title={b.keterangan ?? ''}>
                {b.keterangan ?? '—'}
              </td>
              <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-slate-500">{b.dicatat_oleh}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
