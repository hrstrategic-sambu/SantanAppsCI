import { ClipboardCheck } from 'lucide-react'
import type { BarisAntreanNilai } from '@/app/api/penilaian'

const KELAS_REKOM: Record<string, string> = {
  DIREKOMENDASIKAN: 'bg-[#E6F4EE] text-[#1E5C3A]',
  PERLU_REVISI_PEMATANGAN: 'bg-[#FDF3E6] text-[#8A5A17]',
  TIDAK_DIREKOMENDASIKAN: 'bg-[#ECEFF8] text-slate-600',
}

/** Tabel antrean penilaian ideation (PR-303). */
export default function AntreanNilaiTable({
  baris,
  onPilih,
}: {
  baris: BarisAntreanNilai[]
  onPilih: (ideaCode: string) => void
}) {
  return (
    <div className="pa-dual-scroll-bottom overflow-x-auto">
      <table className="w-full min-w-[980px] border-collapse text-left text-sm">
        <thead className="bg-[#F4F6FC] text-[11px] font-bold uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-3 py-2.5">IDEA CODE</th>
            <th className="px-3 py-2.5">Judul</th>
            <th className="px-3 py-2.5">Departemen</th>
            <th className="px-3 py-2.5">Kategori</th>
            <th className="px-3 py-2.5">Penilaian</th>
            <th className="px-3 py-2.5 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {baris.map((b, i) => (
            <tr key={b.idea_code} className={i % 2 ? 'bg-[#F4F6FC]/60' : 'bg-white'}>
              <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] font-semibold text-[#1A284F]">
                {b.idea_code}
              </td>
              <td className="max-w-[280px] truncate px-3 py-2 text-xs text-slate-700" title={b.judul}>
                {b.judul}
              </td>
              <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">
                {b.departemen}
                <span className="block text-[10px] text-slate-400">{b.unit_usaha}</span>
              </td>
              <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{b.kategori_project ?? '—'}</td>
              <td className="whitespace-nowrap px-3 py-2 text-xs">
                {b.ide_penilaian ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      KELAS_REKOM[b.ide_penilaian.status_rekomendasi] ?? 'bg-slate-100 text-slate-600'
                    }`}
                    title={`Dinilai oleh ${b.ide_penilaian.reviewer_nama}`}
                  >
                    {b.ide_penilaian.hasil_tahap_1 === 'GUGUR'
                      ? 'GUGUR'
                      : `NILAI ${b.ide_penilaian.nilai ?? '—'} · ${b.ide_penilaian.status_rekomendasi}`}
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    Belum dinilai
                  </span>
                )}
              </td>
              <td className="whitespace-nowrap px-3 py-2 text-right">
                <button
                  type="button"
                  onClick={() => onPilih(b.idea_code)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A284F] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#131d3b]"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  {b.sudah_dinilai ? 'Nilai ulang' : 'Nilai'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
