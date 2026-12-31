import { useState } from 'react'
import { Save } from 'lucide-react'
import { toast } from 'sonner'
import { simpanKoreksi } from '@/app/api/poin'
import { TAHAP_POIN } from '@/app/pages/poin/konstanta'

const kelasInput =
  'w-full rounded-xl border border-slate-200 bg-[#f3f3f5] px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#1A284F] focus:bg-white'

/**
 * Koreksi poin manual (FR-POIN-008, BR-601) oleh Komite: menambah baris `buku_poin` jenis
 * KOREKSI (baris lama tidak diubah). Alasan wajib.
 */
export default function FormKoreksi() {
  const [nik, setNik] = useState('')
  const [poin, setPoin] = useState('')
  const [tahap, setTahap] = useState('HASIL')
  const [alasan, setAlasan] = useState('')
  const [memproses, setMemproses] = useState(false)
  const [galat, setGalat] = useState('')
  const [sukses, setSukses] = useState('')

  const kirim = async () => {
    setGalat('')
    setSukses('')
    const n = Number(poin)
    if (!nik.trim()) {
      setGalat('NIK wajib diisi.')
      return
    }
    if (!Number.isInteger(n) || n === 0) {
      setGalat('Poin harus bilangan bulat dan tidak nol (boleh negatif untuk pengurangan).')
      return
    }
    if (!alasan.trim()) {
      setGalat('Alasan wajib diisi untuk baris KOREKSI (BR-601).')
      return
    }
    setMemproses(true)
    const res = await simpanKoreksi({ nik: nik.trim(), poin: n, alasan: alasan.trim(), tahap })
    if (res.ok) {
      toast.success(`Koreksi ${n > 0 ? '+' : ''}${n} poin tercatat untuk ${nik.trim()}`)
      setSukses(`Baris KOREKSI ${res.data.id_mutasi} dicatat (tahun siklus ${res.data.tahun_siklus}).`)
      setPoin('')
      setAlasan('')
    } else if (res.offline) {
      setGalat('Server /api belum aktif — koreksi belum tercatat.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemproses(false)
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="k-nik" className="mb-1 block text-xs font-semibold text-slate-600">
            NIK / ID Karyawan <span className="text-[#B84A4A]">*</span>
          </label>
          <input id="k-nik" value={nik} onChange={(e) => setNik(e.target.value)} placeholder="mis. 20180123" className={kelasInput} />
        </div>
        <div>
          <label htmlFor="k-poin" className="mb-1 block text-xs font-semibold text-slate-600">
            Poin (±) <span className="text-[#B84A4A]">*</span>
          </label>
          <input
            id="k-poin"
            inputMode="numeric"
            value={poin}
            onChange={(e) => setPoin(e.target.value.replace(/[^\d-]/g, ''))}
            placeholder="mis. 5 atau -3"
            className={kelasInput}
          />
        </div>
        <div>
          <label htmlFor="k-tahap" className="mb-1 block text-xs font-semibold text-slate-600">
            Tahap
          </label>
          <select id="k-tahap" value={tahap} onChange={(e) => setTahap(e.target.value)} className={kelasInput}>
            {TAHAP_POIN.map((t) => (
              <option key={t.kode} value={t.kode}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="k-alasan" className="mb-1 block text-xs font-semibold text-slate-600">
          Alasan <span className="text-[#B84A4A]">*</span>
        </label>
        <textarea
          id="k-alasan"
          value={alasan}
          onChange={(e) => setAlasan(e.target.value)}
          placeholder="Alasan koreksi (masuk keterangan baris KOREKSI + audit)"
          className={`${kelasInput} min-h-[64px] resize-y`}
        />
      </div>

      {galat && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">{galat}</div>
      )}
      {sukses && (
        <div className="rounded-xl border border-[#BBE0CE] bg-[#E6F4EE]/60 px-3.5 py-2.5 text-xs text-[#1E5C3A]">{sukses}</div>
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
          <Save className="h-3.5 w-3.5" />
          {memproses ? 'Menyimpan…' : 'Catat Koreksi'}
        </button>
      </div>
    </div>
  )
}
