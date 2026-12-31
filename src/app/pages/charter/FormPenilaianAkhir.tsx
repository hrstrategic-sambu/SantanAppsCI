import { useMemo, useState } from 'react'
import { Save } from 'lucide-react'
import { toast } from 'sonner'
import { tetapkanPenilaianAkhir, type DetailPenilaianAkhir } from '@/app/api/penilaianAkhir'
import { KELAS_INPUT } from '@/app/pages/charter/sesiKonstanta'

/**
 * Form nilai akhir konsensus Komite (FR-AKH-003, BR-406/BR-408, izin `penilaian_akhir.kelola`):
 * nilai item 0–100 tiap kriteria aktif (prefill dari nilai tersimpan atau rata skor panelis),
 * `nilai_akhir` = Σ item, band poin dihitung server dari `standar_poin`.
 */
export default function FormPenilaianAkhir({
  detail,
  onSukses,
}: {
  detail: DetailPenilaianAkhir
  onSukses: () => void
}) {
  const ideaCode = detail.ide.idea_code
  const awal = useMemo(() => {
    const peta: Record<string, string> = {}
    const simpanan = new Map((detail.penilaian?.items ?? []).map((i) => [i.kriteria_kode, i.nilai_item]))
    for (const k of detail.kriteria) {
      const dariSimpanan = simpanan.get(k.kode)
      const dariPanelis = detail.rata_panelis[k.kode]?.rata
      const nilai = dariSimpanan !== undefined ? dariSimpanan : dariPanelis
      peta[k.kode] = nilai !== undefined ? String(nilai) : ''
    }
    return peta
  }, [detail])
  const [nilai, setNilai] = useState<Record<string, string>>(awal)
  const [sesiId, setSesiId] = useState(detail.penilaian?.sesi_id ?? detail.sesi[0]?.id ?? '')
  const [catatan, setCatatan] = useState(detail.penilaian?.catatan ?? '')
  const [sibuk, setSibuk] = useState(false)
  const [galat, setGalat] = useState('')

  const total = useMemo(() => {
    let jumlah = 0
    for (const k of detail.kriteria) {
      const v = Number(nilai[k.kode])
      if (Number.isFinite(v)) jumlah += v
    }
    return Math.round(jumlah * 100) / 100
  }, [detail.kriteria, nilai])

  const terisi = detail.kriteria.filter((k) => String(nilai[k.kode] ?? '').trim() !== '').length

  const simpan = async () => {
    const kosong = detail.kriteria.filter((k) => String(nilai[k.kode] ?? '').trim() === '').map((k) => k.kode)
    if (kosong.length > 0) {
      setGalat(`Masih ada ${kosong.length} item belum dinilai: ${kosong.join(', ')}`)
      return
    }
    const items = detail.kriteria.map((k) => ({ kriteria_kode: k.kode, nilai_item: Number(nilai[k.kode]) }))
    const salah = items.filter((i) => !Number.isFinite(i.nilai_item) || i.nilai_item < 0 || i.nilai_item > 100)
    if (salah.length > 0) {
      setGalat(`Nilai item harus 0–100: ${salah.map((s) => s.kriteria_kode).join(', ')}`)
      return
    }
    setSibuk(true)
    setGalat('')
    const res = await tetapkanPenilaianAkhir(ideaCode, {
      sesi_id: sesiId || undefined,
      items,
      catatan: catatan.trim() || undefined,
    })
    if (res.ok) {
      toast.success(`Nilai akhir ${res.data.nilai_akhir} — band ${res.data.band_poin}`)
      onSukses()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — nilai akhir belum tersimpan.')
    } else {
      const d = (res.detail ?? {}) as Record<string, unknown>
      const extra = [
        d.status_proyek ? `status proyek: ${String(d.status_proyek)}` : '',
        Array.isArray(d.belum_dinilai) ? `belum dinilai: ${(d.belum_dinilai as string[]).join(', ')}` : '',
      ]
        .filter(Boolean)
        .join(' · ')
      setGalat(`${res.kode}: ${res.pesan}${extra ? ` — ${extra}` : ''}`)
    }
    setSibuk(false)
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {detail.kriteria.map((k) => {
          const r = detail.rata_panelis[k.kode]
          return (
            <div
              key={k.kode}
              className="flex flex-wrap items-end justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-700">{k.nama}</p>
                <p className="font-mono text-[10px] text-slate-400">
                  {k.kode} · {k.tahap} · bobot {k.bobot}
                </p>
                <p className="text-[10px] text-slate-500">
                  Rata panelis: {r ? `${r.rata.toFixed(2)} (${r.jumlah})` : 'belum ada'}
                </p>
              </div>
              <label className="text-[10px] font-medium text-slate-500">
                Nilai item (0–100)
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  value={nilai[k.kode] ?? ''}
                  onChange={(e) => setNilai((n) => ({ ...n, [k.kode]: e.target.value }))}
                  className={`mt-0.5 block w-28 tabular-nums ${KELAS_INPUT}`}
                />
              </label>
            </div>
          )
        })}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-[11px] text-slate-500">
          Sesi penilaian akhir (BR-409)
          <select value={sesiId} onChange={(e) => setSesiId(e.target.value)} className={`mt-0.5 block w-full ${KELAS_INPUT}`}>
            <option value="">— sesi terbaru milik ide —</option>
            {detail.sesi.map((s) => (
              <option key={s.id} value={s.id}>
                {s.tanggal} · {s.status} ({s.id.slice(0, 8)})
              </option>
            ))}
          </select>
        </label>
        <label className="text-[11px] text-slate-500">
          Catatan konsensus (opsional)
          <input
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            className={`mt-0.5 block w-full ${KELAS_INPUT}`}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-slate-600">
          Item terisi <strong>{terisi}</strong>/{detail.kriteria.length} · NILAI AKHIR (Σ item){' '}
          <strong className="text-[#1A284F]">{total}</strong>
        </p>
        <button
          type="button"
          onClick={() => void simpan()}
          disabled={sibuk}
          className={
            sibuk
              ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-500'
              : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
          }
        >
          <Save className="h-3.5 w-3.5" />
          {sibuk ? 'Menyimpan…' : 'Tetapkan nilai akhir'}
        </button>
      </div>
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-800">{galat}</div>
      )}
    </div>
  )
}
