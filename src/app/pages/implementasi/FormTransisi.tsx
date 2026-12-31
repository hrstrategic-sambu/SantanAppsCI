import { useState } from 'react'
import { toast } from 'sonner'
import { ubahStatus, type PayloadTransisi } from '@/app/api/implementasi'
import { KENDALA, LABEL_STATUS, TRANSISI } from '@/app/pages/implementasi/konstanta'
import BagianLessonLearned, { LL_AWAL, type LlForm } from '@/app/pages/implementasi/BagianLessonLearned'

const kelasInput =
  'w-full rounded-xl border border-slate-200 bg-[#f3f3f5] px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#1A284F] focus:bg-white'

/**
 * Form transisi status (FR-IMP-002/003): pilih status tujuan sah, catatan wajib (BR-318),
 * kendala untuk DITUNDA (BR-313), Lesson Learned lengkap untuk DITUTUP (BR-314).
 */
export default function FormTransisi({
  ideaCode,
  dari,
  onBatal,
  onSelesai,
}: {
  ideaCode: string
  dari: string | null
  onBatal: () => void
  onSelesai: () => void
}) {
  const opsi = TRANSISI[dari ?? ''] ?? []
  const [ke, setKe] = useState(opsi[0] ?? '')
  const [catatan, setCatatan] = useState('')
  const [kendala, setKendala] = useState('')
  const [ll, setLl] = useState<LlForm>(LL_AWAL)
  const [memproses, setMemproses] = useState(false)
  const [galat, setGalat] = useState('')

  if (opsi.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-[#F4F6FC] px-3 py-2.5 text-[11px] text-slate-600">
        Status saat ini <strong>{LABEL_STATUS[dari ?? ''] ?? '—'}</strong> adalah status akhir — tidak ada transisi
        lanjutan.
      </div>
    )
  }

  const kirim = async () => {
    setGalat('')
    if (!catatan.trim()) {
      setGalat('Catatan wajib diisi saat status berubah (BR-318).')
      return
    }
    const payload: PayloadTransisi = { ke, catatan: catatan.trim() }
    if (ke === 'DITUNDA') {
      if (!kendala) {
        setGalat('Pilih kendala penundaan (BR-313).')
        return
      }
      payload.kendala = kendala
    }
    if (ke === 'DITUTUP') {
      if (!ll.penyebab || !ll.uraian.trim() || !ll.pelajaran.trim() || !ll.rekomendasi.trim()) {
        setGalat('Lesson Learned wajib lengkap: penyebab, uraian kejadian, pelajaran, rekomendasi (BR-314).')
        return
      }
      payload.lesson_learned = {
        penyebab: ll.penyebab,
        uraian_kejadian: ll.uraian.trim(),
        pelajaran: ll.pelajaran.trim(),
        rekomendasi: ll.rekomendasi.trim(),
        link_dokumen: ll.link.trim() || undefined,
      }
    }

    setMemproses(true)
    const res = await ubahStatus(ideaCode, payload)
    if (res.ok) {
      toast.success(`Status ${ideaCode} → ${LABEL_STATUS[res.data.ke] ?? res.data.ke}`)
      onSelesai()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — perubahan status belum tersimpan.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemproses(false)
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
      <div>
        <label htmlFor="ke" className="mb-1 block text-xs font-semibold text-slate-600">
          Status tujuan
        </label>
        <select id="ke" value={ke} onChange={(e) => setKe(e.target.value)} className={kelasInput}>
          {opsi.map((o) => (
            <option key={o} value={o}>
              {LABEL_STATUS[o] ?? o}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="catatan" className="mb-1 block text-xs font-semibold text-slate-600">
          Catatan perubahan status <span className="text-[#B84A4A]">*</span>
        </label>
        <textarea
          id="catatan"
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Alasan / keterangan perubahan status (wajib, BR-318)"
          className={`${kelasInput} min-h-[64px] resize-y`}
        />
      </div>

      {ke === 'DITUNDA' && (
        <div>
          <label htmlFor="kendala" className="mb-1 block text-xs font-semibold text-slate-600">
            Kendala <span className="text-[#B84A4A]">*</span>
          </label>
          <select id="kendala" value={kendala} onChange={(e) => setKendala(e.target.value)} className={kelasInput}>
            <option value="">— pilih kendala —</option>
            {KENDALA.map((k) => (
              <option key={k.kode} value={k.kode}>
                {k.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {ke === 'DITUTUP' && <BagianLessonLearned nilai={ll} onUbah={(patch) => setLl((x) => ({ ...x, ...patch }))} />}

      {galat && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">
          {galat}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onBatal}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-[#F4F6FC]"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={() => void kirim()}
          disabled={memproses}
          className={
            memproses
              ? 'cursor-not-allowed rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white opacity-60'
              : 'rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
          }
        >
          {memproses ? 'Menyimpan…' : 'Simpan Perubahan'}
        </button>
      </div>
    </div>
  )
}
