import type { UsulanPoin } from '@/app/api/poin'
import { KELAS_TAHAP } from '@/app/pages/poin/konstanta'

/** Tabel usulan poin tertinggal dengan kotak centang per baris (BR-611). */
export default function TabelUsulan({
  usulan,
  pilih,
  onToggle,
}: {
  usulan: UsulanPoin[]
  pilih: Set<string>
  onToggle: (kunci: string) => void
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-xs">
        <thead className="bg-[#F4F6FC] text-[10px] uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-3 py-2">✓</th>
            <th className="px-3 py-2">Karyawan</th>
            <th className="px-3 py-2">Tahap</th>
            <th className="px-3 py-2 text-right">Poin</th>
            <th className="px-3 py-2">Sumber</th>
            <th className="px-3 py-2">Keterangan</th>
          </tr>
        </thead>
        <tbody>
          {usulan.map((u) => (
            <tr key={u.kunci} className="border-t border-slate-100">
              <td className="px-3 py-1.5">
                <input
                  type="checkbox"
                  checked={pilih.has(u.kunci)}
                  onChange={() => onToggle(u.kunci)}
                  aria-label={`Pilih usulan ${u.kunci}`}
                />
              </td>
              <td className="whitespace-nowrap px-3 py-1.5 text-slate-700">
                {u.nama} <span className="font-mono text-[10px] text-slate-400">{u.nik}</span>
              </td>
              <td className="whitespace-nowrap px-3 py-1.5">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${KELAS_TAHAP[u.tahap] ?? 'bg-slate-100 text-slate-600'}`}
                >
                  {u.tahap}
                </span>
              </td>
              <td className="whitespace-nowrap px-3 py-1.5 text-right font-bold tabular-nums text-[#1E5C3A]">
                +{u.poin}
              </td>
              <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[10px] text-slate-500">{u.sumber}</td>
              <td className="px-3 py-1.5 text-[11px] text-slate-600">{u.keterangan}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
