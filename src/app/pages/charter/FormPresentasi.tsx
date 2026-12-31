import { useMemo, useState } from 'react'
import { Send } from 'lucide-react'
import { toast } from 'sonner'
import { nilaiPresentasi, type HasilPresentasi, type KriteriaCharter } from '@/app/api/charter'
import SkorPilar from '@/app/pages/charter/SkorPilar'
import {
  KELAS_KEPUTUSAN,
  KELAS_STATUS_SKOR,
  KEPUTUSAN,
  LABEL_STATUS_SKOR,
  hitungTotalLokal,
  statusSkorLokal,
} from '@/app/pages/charter/konstanta'

const kelasInput =
  'w-full rounded-xl border border-slate-200 bg-[#f3f3f5] px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#1A284F] focus:bg-white'

/** Form presentasi charter (FR-CHT-002/003): skor 5 pilar → TOTAL & status BR-404 → keputusan panelis. */
export default function FormPresentasi({
  ideaCode,
  kriteria,
  onSelesai,
}: {
  ideaCode: string
  kriteria: KriteriaCharter[]
  onSelesai: () => void
}) {
  const [skor, setSkor] = useState<Record<string, number | undefined>>({})
  const [keputusan, setKeputusan] = useState('')
  const [catatan, setCatatan] = useState('')
  const [tanggal, setTanggal] = useState('')
  const [memproses, setMemproses] = useState(false)
  const [galat, setGalat] = useState('')
  const [terakhir, setTerakhir] = useState<HasilPresentasi | null>(null)

  const total = useMemo(() => hitungTotalLokal(kriteria, skor), [kriteria, skor])
  const statusLokal = total !== null ? statusSkorLokal(total) : null

  const kirim = async () => {
    setGalat('')
    const belum = kriteria.filter((k) => !skor[k.kode]).map((k) => k.nama)
    if (belum.length > 0) {
      setGalat(`Pilar belum diskor: ${belum.join(', ')}`)
      return
    }
    if (!keputusan) {
      setGalat('Pilih keputusan presentasi (DIJADWALKAN / DISETUJUI / REVISI / DITOLAK).')
      return
    }
    setMemproses(true)
    const res = await nilaiPresentasi(ideaCode, {
      skor: kriteria.map((k) => ({ kriteria_kode: k.kode, skor: Number(skor[k.kode]) })),
      keputusan,
      catatan: catatan.trim() || undefined,
      tanggal_presentasi: tanggal || undefined,
    })
    if (res.ok) {
      setTerakhir(res.data)
      toast.success(`Presentasi ke-${res.data.presentasi_ke} tersimpan · TOTAL ${res.data.total_skor}`)
      onSelesai()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — presentasi belum tersimpan.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemproses(false)
  }

  return (
    <div className="space-y-3">
      <SkorPilar kriteria={kriteria} skor={skor} onSkor={(kode, n) => setSkor((s) => ({ ...s, [kode]: n }))} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="kep" className="mb-1 block text-xs font-semibold text-slate-600">
            Keputusan panelis <span className="text-[#B84A4A]">*</span>
          </label>
          <select id="kep" value={keputusan} onChange={(e) => setKeputusan(e.target.value)} className={kelasInput}>
            <option value="">— pilih —</option>
            {KEPUTUSAN.map((k) => (
              <option key={k.kode} value={k.kode}>
                {k.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="tgl" className="mb-1 block text-xs font-semibold text-slate-600">
            Tanggal presentasi
          </label>
          <input id="tgl" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={kelasInput} />
        </div>
        <div>
          <label htmlFor="cat" className="mb-1 block text-xs font-semibold text-slate-600">
            Catatan
          </label>
          <input id="cat" value={catatan} onChange={(e) => setCatatan(e.target.value)} className={kelasInput} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-[#F4F6FC] px-3.5 py-2 text-xs">
        <div>
          <p className="text-slate-500">TOTAL SKOR (pratinjau)</p>
          <p className="text-lg font-extrabold tabular-nums text-[#1A284F]">{total ?? '—'}</p>
        </div>
        {statusLokal && (
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${KELAS_STATUS_SKOR[statusLokal] ?? 'bg-slate-100 text-slate-600'}`}
          >
            {LABEL_STATUS_SKOR[statusLokal] ?? statusLokal}
          </span>
        )}
        {keputusan && (
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${KELAS_KEPUTUSAN[keputusan] ?? 'bg-slate-100 text-slate-600'}`}
          >
            Keputusan: {keputusan}
          </span>
        )}
      </div>

      {galat && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">{galat}</div>
      )}

      {terakhir && (
        <div className="rounded-xl border border-[#BBE0CE] bg-[#E6F4EE]/60 px-3.5 py-2.5 text-[11px] text-[#1E5C3A]">
          Presentasi ke-{terakhir.presentasi_ke} tersimpan · TOTAL {terakhir.total_skor} · {terakhir.status_skor} ·
          keputusan {terakhir.keputusan}
          {terakhir.gerbang_dijalankan.diperlukan && (terakhir.gerbang_dijalankan.terbuka ? ' · gerbang DIJALANKAN terbuka' : ' · gerbang DIJALANKAN tertutup')}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void kirim()}
          disabled={memproses}
          className={
            memproses
              ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white opacity-60'
              : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
          }
        >
          <Send className="h-3.5 w-3.5" />
          {memproses ? 'Menyimpan…' : 'Simpan Presentasi'}
        </button>
      </div>
    </div>
  )
}
