import { useState } from 'react'
import { Trash2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { ubahTim, type AnggotaTim, type GerbangTim } from '@/app/api/implementasi'
import { PERAN_TIM, labelPeranTim } from '@/app/pages/implementasi/konstanta'
import TimGerbang from '@/app/pages/implementasi/TimGerbang'

/**
 * Panel tim proyek (FR-IMP-004, BR-316): daftar anggota + tambah/hapus (nama & departemen
 * diambil server dari master karyawan) + status gerbang tim.
 */
export default function TimPanel({
  ideaCode,
  tim,
  gerbang,
  onBerubah,
}: {
  ideaCode: string
  tim: AnggotaTim[]
  gerbang: GerbangTim
  onBerubah: () => void
}) {
  const [peran, setPeran] = useState('ANGGOTA')
  const [nik, setNik] = useState('')
  const [memproses, setMemproses] = useState(false)
  const [galat, setGalat] = useState('')

  const kirim = async (aksi: 'TAMBAH' | 'HAPUS', peranTim: string, nikTarget: string) => {
    setGalat('')
    if (!nikTarget.trim()) {
      setGalat('Masukkan NIK / ID Karyawan.')
      return
    }
    setMemproses(true)
    const res = await ubahTim(ideaCode, { aksi, peran_tim: peranTim, nik: nikTarget.trim() })
    if (res.ok) {
      toast.success(aksi === 'TAMBAH' ? 'Anggota tim ditambahkan' : 'Anggota tim dihapus')
      if (aksi === 'TAMBAH') setNik('')
      onBerubah()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — perubahan tim belum tersimpan.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemproses(false)
  }

  return (
    <div className="space-y-3">
      <TimGerbang gerbang={gerbang} />

      <div className="overflow-hidden rounded-xl border border-slate-200">
        {tim.length === 0 ? (
          <p className="px-3 py-4 text-center text-[11px] text-slate-400">Belum ada anggota tim.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F6FC] text-[10px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-2">Peran</th>
                <th className="px-3 py-2">NIK</th>
                <th className="px-3 py-2">Nama</th>
                <th className="px-3 py-2">Departemen</th>
                <th className="px-3 py-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {tim.map((t, i) => (
                <tr key={t.id} className={i % 2 ? 'bg-[#F4F6FC]/60' : 'bg-white'}>
                  <td className="whitespace-nowrap px-3 py-1.5 font-semibold text-[#1A284F]">
                    {labelPeranTim(t.peran_tim)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11px] text-slate-600">{t.nik}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-slate-700">{t.nama}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-slate-500">{t.departemen ?? '—'}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => void kirim('HAPUS', t.peran_tim, t.nik)}
                      disabled={memproses}
                      aria-label={`Hapus ${t.nama}`}
                      className="inline-flex items-center justify-center rounded-lg p-1.5 text-[#B84A4A] transition-colors hover:bg-[#FBECE5] disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Peran tim"
          value={peran}
          onChange={(e) => setPeran(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-[#1A284F]"
        >
          {PERAN_TIM.map((p) => (
            <option key={p.kode} value={p.kode}>
              {p.label}
            </option>
          ))}
        </select>
        <input
          value={nik}
          onChange={(e) => setNik(e.target.value)}
          placeholder="NIK / ID Karyawan"
          className="w-40 rounded-xl border border-slate-200 bg-[#f3f3f5] px-3 py-2 text-xs outline-none focus:border-[#1A284F] focus:bg-white"
        />
        <button
          type="button"
          onClick={() => void kirim('TAMBAH', peran, nik)}
          disabled={memproses}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b] disabled:opacity-50"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Tambah
        </button>
      </div>

      {galat && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">
          {galat}
        </div>
      )}
    </div>
  )
}
