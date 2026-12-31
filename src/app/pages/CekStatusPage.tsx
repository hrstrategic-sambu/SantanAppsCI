import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Search, ShieldCheck } from 'lucide-react'
import logoSG from '@/imports/Logo_Sambu_Group_transparent.png'
import { cn } from '@/app/utils/cn'
import KartuStatus, { type BarisStatus } from '@/app/pages/cek-status/KartuStatus'
import { apiUrl } from '@/app/api/klien'

/**
 * "Cek status ide saya" — halaman publik (FR-IDE-004, BR-302): tanpa login, tanpa data pribadi
 * selain tahap/rekomendasi/kategori/status/tanggal pembaruan. Memakai `GET /api/ide/status`.
 */
export default function CekStatusPage() {
  const [mode, setMode] = useState<'kode' | 'nik'>('kode')
  const [nilai, setNilai] = useState('')
  const [memuat, setMemuat] = useState(false)
  const [galat, setGalat] = useState('')
  const [hasil, setHasil] = useState<BarisStatus[] | null>(null)

  const cari = async (e: FormEvent) => {
    e.preventDefault()
    const isi = nilai.trim()
    if (!isi) {
      setGalat(mode === 'kode' ? 'Masukkan IDEA CODE, mis. ID-2026-DRP-07.' : 'Masukkan NIK / ID Karyawan.')
      return
    }
    setGalat('')
    setHasil(null)
    setMemuat(true)
    try {
      const res = await fetch(apiUrl('ide', 'status', { [mode]: isi }))
      const tipe = res.headers.get('content-type') ?? ''
      if (!tipe.includes('application/json')) {
        setGalat('Layanan status ide belum tersedia (server /api belum aktif).')
        return
      }
      const data = (await res.json()) as { baris?: BarisStatus[]; error?: { pesan?: string } }
      if (!res.ok) {
        setGalat(data.error?.pesan ?? 'Permintaan ditolak server.')
        return
      }
      setHasil(data.baris ?? [])
    } catch {
      setGalat('Tidak dapat menghubungi server. Periksa koneksi Anda.')
    } finally {
      setMemuat(false)
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#1A284F]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke halaman masuk
        </Link>

        <div className="mt-6 flex flex-col items-center text-center">
          <img src={logoSG} alt="Sambu Group" className="h-16 object-contain" />
          <h1 className="mt-3 text-2xl font-semibold text-[#1A284F]">Cek Status Ide Saya</h1>
          <p className="mt-1 max-w-lg text-sm text-slate-500">
            Tanpa login. Masukkan IDEA CODE atau NIK untuk melihat tahap terkini, rekomendasi, kategori proyek, dan
            status tindak lanjut.
          </p>
        </div>

        <form
          onSubmit={cari}
          className="mx-auto mt-6 max-w-xl space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex overflow-hidden rounded-xl border border-slate-200" role="group" aria-label="Mode pencarian">
            {(['kode', 'nik'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m)
                  setGalat('')
                }}
                className={cn(
                  'flex-1 px-3 py-2 text-xs font-semibold transition-colors',
                  mode === m ? 'bg-[#1A284F] text-white' : 'bg-white text-slate-600 hover:bg-[#F4F6FC]',
                )}
                aria-pressed={mode === m}
              >
                {m === 'kode' ? 'IDEA CODE' : 'NIK'}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={nilai}
              onChange={(e) => setNilai(e.target.value)}
              placeholder={mode === 'kode' ? 'ID-2026-DRP-07' : 'mis. 20180123'}
              className="w-full rounded-xl border border-slate-200 bg-[#f3f3f5] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#1A284F] focus:bg-white"
            />
          </div>
          {galat && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">
              {galat}
            </div>
          )}
          <button
            type="submit"
            disabled={memuat}
            className={cn(
              'w-full rounded-xl bg-[#1A284F] py-2.5 text-sm font-semibold text-white transition-colors',
              memuat ? 'cursor-not-allowed opacity-60' : 'hover:bg-[#131d3b]',
            )}
          >
            {memuat ? 'Mencari…' : 'Cek Status'}
          </button>
        </form>

        {hasil !== null && (
          <div className="mx-auto mt-6 max-w-xl space-y-3">
            {hasil.length === 0 ? (
              <p className="rounded-2xl border border-slate-200 bg-[#F4F6FC] p-4 text-center text-sm text-slate-600">
                Tidak ada ide yang cocok dengan pencarian Anda.
              </p>
            ) : (
              hasil.map((b) => <KartuStatus key={b.idea_code} baris={b} />)
            )}
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-[#248277]" />
              Halaman ini tidak menampilkan data pribadi apa pun (BR-302, BR-104).
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
