import { useState } from 'react'
import { CalendarPlus } from 'lucide-react'
import { toast } from 'sonner'
import { jadwalkanSesi } from '@/app/api/sesi'
import { JENIS_SESI_UI, KELAS_INPUT, labelJenisSesi } from '@/app/pages/charter/sesiKonstanta'

/**
 * Form jadwal sesi panelis (FR-AKH-002, izin `sesi.kelola`): IDEA CODE, jenis, tanggal, jam,
 * lokasi, daftar NIK panelis (pisahkan dengan spasi/koma). Server membuat token sesi.
 */
export default function FormJadwalSesi({ onSukses }: { onSukses: (id: string) => void }) {
  const [ideaCode, setIdeaCode] = useState('')
  const [jenis, setJenis] = useState('PRESENTASI_CHARTER')
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().slice(0, 10))
  const [jam, setJam] = useState('')
  const [lokasi, setLokasi] = useState('')
  const [panelisTeks, setPanelisTeks] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [galat, setGalat] = useState('')

  const kirim = async () => {
    const kode = ideaCode.trim().toUpperCase()
    if (!kode) {
      setGalat('IDEA CODE wajib diisi.')
      return
    }
    if (!tanggal) {
      setGalat('Tanggal sesi wajib diisi.')
      return
    }
    const niks = panelisTeks
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    setSibuk(true)
    setGalat('')
    const res = await jadwalkanSesi({
      idea_code: kode,
      jenis,
      tanggal,
      jam: jam || undefined,
      lokasi: lokasi.trim() || undefined,
      panelis: niks.map((nik) => ({ nik })),
    })
    if (res.ok) {
      toast.success(`Sesi ${labelJenisSesi(res.data.jenis)} dijadwalkan — token ${res.data.token}`)
      setIdeaCode('')
      setJam('')
      setLokasi('')
      setPanelisTeks('')
      onSukses(res.data.id)
    } else if (res.offline) {
      setGalat('Server /api belum aktif — sesi belum dapat dijadwalkan.')
    } else {
      const d = (res.detail ?? {}) as Record<string, unknown>
      const hilang = Array.isArray(d.nik_tidak_ditemukan) ? (d.nik_tidak_ditemukan as string[]).join(', ') : ''
      const nonaktif = Array.isArray(d.nik_nonaktif) ? (d.nik_nonaktif as string[]).join(', ') : ''
      const extra = [
        hilang ? `NIK tidak ditemukan: ${hilang}` : '',
        nonaktif ? `NIK nonaktif: ${nonaktif}` : '',
        d.status_proyek ? `status proyek: ${String(d.status_proyek)}` : '',
      ]
        .filter(Boolean)
        .join(' · ')
      setGalat(`${res.kode}: ${res.pesan}${extra ? ` — ${extra}` : ''}`)
    }
    setSibuk(false)
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2 md:grid-cols-3">
        <label className="text-[11px] text-slate-500">
          IDEA CODE
          <input
            value={ideaCode}
            onChange={(e) => setIdeaCode(e.target.value.toUpperCase())}
            placeholder="ID-2026-DEPT-001"
            className={`mt-0.5 block w-full font-mono ${KELAS_INPUT}`}
          />
        </label>
        <label className="text-[11px] text-slate-500">
          Jenis sesi
          <select value={jenis} onChange={(e) => setJenis(e.target.value)} className={`mt-0.5 block w-full ${KELAS_INPUT}`}>
            {JENIS_SESI_UI.map((j) => (
              <option key={j.kode} value={j.kode}>
                {j.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-[11px] text-slate-500">
          Tanggal
          <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={`mt-0.5 block w-full ${KELAS_INPUT}`} />
        </label>
        <label className="text-[11px] text-slate-500">
          Jam (opsional)
          <input type="time" value={jam} onChange={(e) => setJam(e.target.value)} className={`mt-0.5 block w-full ${KELAS_INPUT}`} />
        </label>
        <label className="text-[11px] text-slate-500 md:col-span-2">
          Lokasi (opsional)
          <input value={lokasi} onChange={(e) => setLokasi(e.target.value)} placeholder="Ruang rapat / Zoom" className={`mt-0.5 block w-full ${KELAS_INPUT}`} />
        </label>
      </div>
      <label className="block text-[11px] text-slate-500">
        NIK panelis (pisahkan dengan spasi atau koma — boleh kosong, dapat ditambah kemudian)
        <textarea
          value={panelisTeks}
          onChange={(e) => setPanelisTeks(e.target.value)}
          rows={2}
          placeholder="10023, 10045, 10067"
          className={`mt-0.5 block w-full font-mono ${KELAS_INPUT}`}
        />
      </label>
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-800">{galat}</div>
      )}
      <button
        type="button"
        onClick={() => void kirim()}
        disabled={sibuk}
        className={
          sibuk
            ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-500'
            : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
        }
      >
        <CalendarPlus className="h-3.5 w-3.5" />
        {sibuk ? 'Menjadwalkan…' : 'Jadwalkan sesi'}
      </button>
    </div>
  )
}
