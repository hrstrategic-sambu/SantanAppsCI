import { useState } from 'react'
import { RefreshCcw } from 'lucide-react'
import { toast } from 'sonner'
import { KELAS_STATUS_KIRIM, STATUS_KIRIM, type BatchKirim, ubahStatusKirim } from '@/app/api/rekap'
import { KELAS_INPUT, tanggalWaktu } from '@/app/pages/rekap/konstanta'

const STATUS_UBAH = ['TERKIRIM', 'DIVERIFIKASI', 'REVISI', 'DITOLAK']

/**
 * Kartu satu batch kirim POJS (FR-REK-007, BR-713): identitas (unit, versi, checksum, jumlah
 * baris), status kirim + riwayat kirim/ubah, dan aksi catat status verifikasi POJS
 * (`POST /api/rekap/kirim/status`) — hanya untuk batch yang sudah pernah dikirim.
 */
export default function KartuBatchKirim({
  batch,
  bolehKelola,
  onSukses,
}: {
  batch: BatchKirim
  bolehKelola: boolean
  onSukses: () => void
}) {
  const [ke, setKe] = useState(batch.status)
  const [catatan, setCatatan] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [galat, setGalat] = useState('')
  const bisaUbah = bolehKelola && batch.dikirim_oleh !== null

  const simpan = async () => {
    if (ke === batch.status && !catatan.trim()) {
      setGalat('Pilih status baru atau isi catatan.')
      return
    }
    setSibuk(true)
    setGalat('')
    const res = await ubahStatusKirim({ batch_id: batch.id, status: ke, catatan: catatan.trim() || undefined })
    if (res.ok) {
      toast.success(`Batch ${res.data.unit_usaha} v${res.data.versi} → ${STATUS_KIRIM[res.data.ke] ?? res.data.ke}`)
      setCatatan('')
      onSukses()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — status belum tersimpan.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setSibuk(false)
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1A284F]">
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${KELAS_STATUS_KIRIM[batch.status] ?? 'bg-slate-100 text-slate-600'}`}>
              {STATUS_KIRIM[batch.status] ?? batch.status}
            </span>
            <span className="truncate">{batch.unit_usaha}</span>
            <span className="rounded-full bg-[#EAEFF9] px-2 py-0.5 text-[10px] font-semibold text-[#1E3A6E]">
              v{batch.versi}
            </span>
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {batch.jumlah_baris} baris · percobaan {batch.percobaan} · checksum{' '}
            <span className="font-mono" title={batch.checksum}>
              {batch.checksum.slice(0, 16)}…
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {batch.dikirim_pada
              ? `Dikirim ${tanggalWaktu(batch.dikirim_pada)} oleh ${batch.dikirim_oleh ?? '—'}`
              : 'Belum dikirim'}
            {batch.status_diperbarui_pada
              ? ` · status ${tanggalWaktu(batch.status_diperbarui_pada)} oleh ${batch.status_diperbarui_oleh ?? '—'}`
              : ''}
          </p>
          {batch.catatan && <p className="mt-1 rounded-xl bg-[#F4F6FC] p-2 text-[11px] text-slate-600">Catatan: {batch.catatan}</p>}
        </div>
      </div>

      {bisaUbah && (
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="text-[10px] text-slate-500">
            Status verifikasi POJS
            <select value={ke} onChange={(e) => setKe(e.target.value)} className={`mt-0.5 block w-36 ${KELAS_INPUT}`}>
              {STATUS_UBAH.map((s) => (
                <option key={s} value={s}>
                  {STATUS_KIRIM[s] ?? s}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-[180px] flex-1 text-[10px] text-slate-500">
            Catatan (opsional)
            <input value={catatan} onChange={(e) => setCatatan(e.target.value)} className={`mt-0.5 block w-full ${KELAS_INPUT}`} />
          </label>
          <button
            type="button"
            onClick={() => void simpan()}
            disabled={sibuk}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 hover:bg-[#F4F6FC] disabled:opacity-50"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            {sibuk ? 'Menyimpan…' : 'Perbarui status'}
          </button>
        </div>
      )}
      {!bolehKelola && batch.dikirim_oleh !== null && (
        <p className="mt-1 text-[10px] text-slate-400">
          Perubahan status hanya untuk KOMITE / ADMINISTRATOR (izin rekap.kelola).
        </p>
      )}
      {galat && (
        <div className="mt-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-800">{galat}</div>
      )}
    </div>
  )
}
