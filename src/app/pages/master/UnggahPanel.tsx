import { useRef, useState } from 'react'
import { FileSpreadsheet, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { berkasKeBase64 } from '@/app/api/klien'
import { unggahMaster, type HasilUnggah } from '@/app/api/master'
import { cn } from '@/app/utils/cn'
import UnggahHasil from '@/app/pages/master/UnggahHasil'

const MAKS_BYTE = 4 * 1024 * 1024

/**
 * Panel unggah Master Karyawan (FR-MK-001…004, PR-201).
 * Berkas dibaca di peramban → base64 → `POST /api/master/karyawan/unggah`.
 */
export default function UnggahPanel({ onSelesai, onTutup }: { onSelesai: () => void; onTutup: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [berkas, setBerkas] = useState<File | null>(null)
  const [memproses, setMemproses] = useState(false)
  const [galat, setGalat] = useState('')
  const [hasil, setHasil] = useState<HasilUnggah | null>(null)

  const pilihBerkas = (f: File | null) => {
    setHasil(null)
    setGalat('')
    if (!f) {
      setBerkas(null)
      return
    }
    const nama = f.name.toLowerCase()
    if (!nama.endsWith('.xlsx') && !nama.endsWith('.xls') && !nama.endsWith('.csv')) {
      setBerkas(null)
      setGalat('Berkas harus .xlsx / .xls / .csv')
      return
    }
    if (f.size > MAKS_BYTE) {
      setBerkas(null)
      setGalat('Ukuran berkas melebihi 4 MB (batas payload server).')
      return
    }
    setBerkas(f)
  }

  const kirim = async () => {
    if (!berkas) {
      setGalat('Pilih berkas terlebih dahulu.')
      return
    }
    setGalat('')
    setHasil(null)
    setMemproses(true)
    try {
      const base64 = await berkasKeBase64(berkas)
      const res = await unggahMaster(berkas.name, base64)
      if (res.ok) {
        setHasil(res.data)
        toast.success(`Unggah selesai: ${res.data.jumlah_diterima} diterima, ${res.data.jumlah_ditolak} ditolak`)
        onSelesai()
      } else if (res.offline) {
        setGalat('Server /api belum aktif — unggah master hanya tersedia saat /api berjalan.')
      } else {
        setGalat(`${res.kode}: ${res.pesan}`)
      }
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Gagal membaca berkas')
    } finally {
      setMemproses(false)
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#1A284F]">
            <Upload className="h-4 w-4" />
            Unggah Master Karyawan (19 kolom)
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Header baris pertama sesuai format PA (ID Karyawan, Nama, Divisi, Departement, Role, Groupings, Status
            Karyawan, Unit Usaha, …). Baris gagal tidak membatalkan baris lain.
          </p>
        </div>
        <button
          type="button"
          onClick={onTutup}
          aria-label="Tutup panel unggah"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-[#F4F6FC] hover:text-[#1A284F]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => pilihBerkas(e.target.files?.[0] ?? null)}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-[#F4F6FC] hover:text-[#1A284F]"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Pilih berkas
        </button>
        <span className="text-xs text-slate-500">
          {berkas ? `${berkas.name} (${Math.round(berkas.size / 1024)} KB)` : 'Belum ada berkas'}
        </span>
        <button
          type="button"
          onClick={kirim}
          disabled={memproses || !berkas}
          className={cn(
            'ml-auto flex items-center gap-2 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors',
            memproses || !berkas ? 'cursor-not-allowed opacity-50' : 'hover:bg-[#131d3b]',
          )}
        >
          <Upload className="h-3.5 w-3.5" />
          {memproses ? 'Memproses…' : 'Unggah'}
        </button>
      </div>

      {galat && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">
          {galat}
        </div>
      )}

      {hasil && <UnggahHasil hasil={hasil} />}
    </div>
  )
}
