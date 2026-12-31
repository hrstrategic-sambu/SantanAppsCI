import { useMemo, useState } from 'react'
import { Send } from 'lucide-react'
import { toast } from 'sonner'
import { kirimNilaiPanelis, type KriteriaSesi, type PanelisSesi } from '@/app/api/sesi'
import { KELAS_INPUT, samarNik } from '@/app/pages/charter/sesiKonstanta'

const SKOR_SAH = [1, 2, 3, 4, 5]

/**
 * Layar panelis (FR-AKH-002, izin `sesi.nilai`): pilih nama panelis → isi 4 digit terakhir NIK
 * → beri skor 1–5 tiap kriteria (tombol angka, ramah keyboard). Pengiriman ulang mengganti skor
 * sebelumnya (BR-407). `nilai = bobot × skor × 20`.
 */
export default function FormNilaiPanelis({
  sesiId,
  panelis,
  kriteria,
  onSukses,
}: {
  sesiId: string
  panelis: PanelisSesi[]
  kriteria: KriteriaSesi[]
  onSukses: () => void
}) {
  const [nik, setNik] = useState(panelis[0]?.nik ?? '')
  const [pin, setPin] = useState('')
  const [skor, setSkor] = useState<Record<string, number>>({})
  const [sibuk, setSibuk] = useState(false)
  const [galat, setGalat] = useState('')

  const total = useMemo(() => {
    let jumlah = 0
    for (const k of kriteria) {
      const s = skor[k.kode]
      if (s) jumlah += k.bobot * s * 20
    }
    return Math.round(jumlah * 100) / 100
  }, [kriteria, skor])

  const terisi = kriteria.filter((k) => Boolean(skor[k.kode])).length

  const kirim = async () => {
    if (!nik) {
      setGalat('Pilih nama panelis terlebih dahulu.')
      return
    }
    if (!/^\d{4}$/.test(pin)) {
      setGalat('Isi 4 digit terakhir NIK panelis.')
      return
    }
    if (terisi < kriteria.length) {
      setGalat(`Masih ada ${kriteria.length - terisi} kriteria yang belum diberi skor.`)
      return
    }
    setSibuk(true)
    setGalat('')
    const res = await kirimNilaiPanelis(sesiId, {
      nik,
      pin,
      skor: kriteria.map((k) => ({ kriteria_kode: k.kode, skor: skor[k.kode] })),
    })
    if (res.ok) {
      toast.success(
        `Skor ${res.data.nama} terkirim — total ${res.data.total}` +
          (res.data.diganti > 0 ? ' (mengganti skor sebelumnya)' : ''),
      )
      setSkor({})
      setPin('')
      onSukses()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — skor belum terkirim.')
    } else {
      const d = (res.detail ?? {}) as Record<string, unknown>
      const belum = Array.isArray(d.belum_diskor) ? (d.belum_diskor as string[]).join(', ') : ''
      setGalat(`${res.kode}: ${res.pesan}${belum ? ` — belum diskor: ${belum}` : ''}`)
    }
    setSibuk(false)
  }

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-[#F4F6FC]/60 p-3">
      <p className="text-xs font-bold text-[#1A284F]">Layar panelis — kirim skor</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-[11px] text-slate-500">
          Nama panelis
          <select value={nik} onChange={(e) => setNik(e.target.value)} className={`mt-0.5 block w-full ${KELAS_INPUT}`}>
            {panelis.map((p) => (
              <option key={p.id} value={p.nik}>
                {p.nama} — {samarNik(p.nik)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-[11px] text-slate-500">
          4 digit terakhir NIK (verifikasi)
          <input
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            inputMode="numeric"
            placeholder="••••"
            className={`mt-0.5 block w-32 tracking-widest ${KELAS_INPUT}`}
          />
        </label>
      </div>

      <div className="space-y-2">
        {kriteria.map((k) => (
          <div key={k.kode} className="rounded-xl border border-slate-200 bg-white p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-700">{k.nama}</p>
                <p className="font-mono text-[10px] text-slate-400">
                  {k.kode}
                  {k.tahap ? ` · ${k.tahap}` : ''} · bobot {k.bobot}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {SKOR_SAH.map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={skor[k.kode] === n}
                    onClick={() => setSkor((s) => ({ ...s, [k.kode]: n }))}
                    className={
                      skor[k.kode] === n
                        ? 'h-7 w-7 rounded-lg bg-[#1A284F] text-[11px] font-bold text-white'
                        : 'h-7 w-7 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-[#F4F6FC]'
                    }
                  >
                    {n}
                  </button>
                ))}
                <span className="ml-1 w-14 text-right text-[10px] tabular-nums text-slate-500">
                  {skor[k.kode] ? Math.round(k.bobot * skor[k.kode] * 20 * 100) / 100 : '—'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-slate-600">
          Kriteria terisi <strong>{terisi}</strong>/{kriteria.length} · total sementara{' '}
          <strong className="text-[#1A284F]">{total}</strong>
        </p>
        <button
          type="button"
          onClick={() => void kirim()}
          disabled={sibuk || panelis.length === 0}
          className={
            sibuk || panelis.length === 0
              ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-500'
              : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
          }
        >
          <Send className="h-3.5 w-3.5" />
          {sibuk ? 'Mengirim…' : 'Kirim skor'}
        </button>
      </div>
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-800">{galat}</div>
      )}
    </div>
  )
}
