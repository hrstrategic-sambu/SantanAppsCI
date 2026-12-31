import { Download } from 'lucide-react'
import type { HasilUnggah } from '@/app/api/master'

/** Ringkasan hasil unggah master + daftar baris gagal + tautan unduh CSV (FR-MK-003). */
export default function UnggahHasil({ hasil }: { hasil: HasilUnggah }) {
  return (
    <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-[#F4F6FC] p-3">
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="rounded-full bg-white px-2.5 py-1 font-semibold text-[#1A284F]">
          {hasil.jumlah_baris} baris
        </span>
        <span className="rounded-full bg-[#E6F4EE] px-2.5 py-1 font-semibold text-[#1E5C3A]">
          {hasil.jumlah_diterima} diterima
        </span>
        <span className="rounded-full bg-[#FBECE5] px-2.5 py-1 font-semibold text-[#8A3B22]">
          {hasil.jumlah_ditolak} ditolak
        </span>
        {typeof hasil.peran_berubah === 'number' && (
          <span className="rounded-full bg-[#EAF2FB] px-2.5 py-1 font-semibold text-[#1E4E8C]">
            {hasil.peran_berubah} perubahan ROLE
          </span>
        )}
        {hasil.unduh_gagal && (
          <a
            href={hasil.unduh_gagal}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2F5597] hover:underline"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh baris gagal (CSV)
          </a>
        )}
      </div>

      {hasil.sinkron_peran && hasil.sinkron_peran !== 'OK' && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] text-amber-800">
          Sinkron ROLE ke hak akses: {hasil.sinkron_peran}
        </p>
      )}

      {hasil.gagal.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-[11px]">
            <thead className="bg-[#F4F6FC] text-[10px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-1.5">Baris</th>
                <th className="px-3 py-1.5">Kode</th>
                <th className="px-3 py-1.5">Alasan</th>
              </tr>
            </thead>
            <tbody>
              {hasil.gagal.slice(0, 15).map((g) => (
                <tr key={`${g.nomor_baris}-${g.kode}`} className="border-t border-slate-100">
                  <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-slate-600">{g.nomor_baris}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono font-semibold text-[#B84A4A]">{g.kode}</td>
                  <td className="px-3 py-1.5 text-slate-600">{g.alasan}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {hasil.gagal.length > 15 && (
            <p className="border-t border-slate-100 px-3 py-1.5 text-[10px] text-slate-500">
              Menampilkan 15 dari {hasil.gagal.length} baris gagal — unduh CSV untuk daftar lengkap.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
