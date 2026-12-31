import { Users } from 'lucide-react'
import type { BarisKaryawan } from '@/app/api/master'
import DualScrollTableContainer from '@/app/components/ui/DualScrollTableContainer'
import EmptyState from '@/app/components/ui/EmptyState'

const KOLOM = [
  'ID Karyawan',
  'Nama',
  'Unit Usaha',
  'Divisi',
  'Departemen',
  'Jabatan',
  'Role',
  'Groupings',
  'Status',
  'PERAN CI',
  'Aktif',
]

/** Tabel Master Karyawan — header beku, scrollbar ganda (DualScrollTableContainer PA). */
export default function KaryawanTable({
  baris,
  memuat,
  offline,
}: {
  baris: BarisKaryawan[]
  memuat: boolean
  offline: boolean
}) {
  return (
    <DualScrollTableContainer freezeHeader>
      <table className="w-full min-w-[1180px] border-collapse text-left text-sm">
        <thead className="bg-[#1A284F] text-[11px] font-bold uppercase tracking-wide text-white">
          <tr>
            {KOLOM.map((k) => (
              <th key={k} className="whitespace-nowrap px-3 py-2.5">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {baris.length === 0 ? (
            <tr>
              <td colSpan={KOLOM.length}>
                <EmptyState
                  icon={Users}
                  title={memuat ? 'Memuat data karyawan…' : offline ? 'Belum tersambung ke /api' : 'Tidak ada karyawan'}
                  description="Ubah filter atau unggah berkas master 19 kolom."
                />
              </td>
            </tr>
          ) : (
            baris.map((k, i) => (
              <tr key={k.id_karyawan} className={i % 2 ? 'bg-[#F4F6FC]/60' : 'bg-white'}>
                <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] font-semibold text-[#1A284F]">
                  {k.id_karyawan}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-700">{k.nama}</td>
                <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{k.unit_usaha}</td>
                <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{k.divisi}</td>
                <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{k.departemen}</td>
                <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{k.jabatan ?? '—'}</td>
                <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{k.role ?? '—'}</td>
                <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{k.groupings ?? '—'}</td>
                <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{k.status_karyawan}</td>
                <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">
                  {k.peran_ci ?? '—'}
                  {k.peran_ci_override ? ' *' : ''}
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <span
                    className={
                      k.aktif
                        ? 'rounded-full bg-[#E6F4EE] px-2 py-0.5 text-[10px] font-semibold text-[#1E5C3A]'
                        : 'rounded-full bg-[#ECEFF8] px-2 py-0.5 text-[10px] font-semibold text-slate-600'
                    }
                  >
                    {k.aktif ? 'Aktif' : 'Nonaktif'}
                  </span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </DualScrollTableContainer>
  )
}
