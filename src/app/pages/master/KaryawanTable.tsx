import { Users } from 'lucide-react'
import { HEADER_UNGGAH_KARYAWAN, type BarisKaryawan } from '@/app/api/master'
import DualScrollTableContainer from '@/app/components/ui/DualScrollTableContainer'
import EmptyState from '@/app/components/ui/EmptyState'

/** Kolom tabel = format unggah 12 kolom + status aktif. */
const KOLOM = [...HEADER_UNGGAH_KARYAWAN, 'STATUS']

const SEL = 'whitespace-nowrap px-3 py-2 text-xs text-slate-600'

/** Tabel Master Karyawan — header beku, scrollbar ganda (DualScrollTableContainer PA). */
export default function KaryawanTable({
  baris,
  memuat,
  offline,
  nomorAwal = 1,
}: {
  baris: BarisKaryawan[]
  memuat: boolean
  offline: boolean
  /** Nomor urut baris pertama pada halaman aktif. */
  nomorAwal?: number
}) {
  return (
    <DualScrollTableContainer freezeHeader>
      <table className="w-full min-w-[1280px] border-collapse text-left text-sm">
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
                  description="Ubah filter atau unggah berkas Master Karyawan (12 kolom)."
                />
              </td>
            </tr>
          ) : (
            baris.map((k, i) => (
              <tr key={k.id_karyawan} className={i % 2 ? 'bg-[#F4F6FC]/60' : 'bg-white'}>
                <td className={`${SEL} tabular-nums text-slate-400`}>{nomorAwal + i}</td>
                <td className={`${SEL} font-mono text-[11px]`}>{k.reg_no ?? '—'}</td>
                <td
                  className="whitespace-nowrap px-3 py-2 font-mono text-[11px] font-semibold text-[#1A284F]"
                  title="Kode unik & kredensial login"
                >
                  {k.id_karyawan}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-xs font-medium text-slate-700">{k.nama}</td>
                <td className={SEL}>{k.unit_usaha}</td>
                <td className={SEL}>{k.divisi}</td>
                <td className={SEL}>{k.departemen}</td>
                <td className={SEL}>{k.bagian ?? '—'}</td>
                <td className={SEL}>{k.jabatan ?? '—'}</td>
                <td className={SEL}>
                  {k.peran_ci ?? '—'}
                  {k.peran_ci_override ? ' *' : ''}
                </td>
                <td className={`${SEL} font-mono text-[11px]`}>{k.kode_kpi ?? '—'}</td>
                <td className={SEL}>
                  {k.role ? (
                    <span className="flex flex-wrap gap-1">
                      {k.role.split(',').map((r) => (
                        <span
                          key={r}
                          className="rounded-full bg-[#EAF2FB] px-2 py-0.5 text-[10px] font-semibold text-[#1E4E8C]"
                        >
                          {r.trim()}
                        </span>
                      ))}
                    </span>
                  ) : (
                    '—'
                  )}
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
