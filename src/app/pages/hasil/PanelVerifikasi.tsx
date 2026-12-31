import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Info, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import {
  ambilLaporan,
  JENIS_SAVING_LABEL,
  KELAS_STATUS_LAPORAN,
  STATUS_LAPORAN,
  verifikasiSaving,
  type DetailLaporan,
} from '@/app/api/laporan'
import { KELAS_INPUT } from '@/app/pages/charter/sesiKonstanta'

function idKomponen(k: { id?: string; no?: number }): string {
  return k.id ?? `no-${k.no ?? 0}`
}

/**
 * Panel verifikasi saving satu laporan (FR-HSL-003/004, BR-505/BR-506): isi nilai terverifikasi
 * + jenis tiap komponen lalu TERVERIFIKASI, atau KOREKSI dengan catatan wajib. Hanya laporan
 * berstatus DIKIRIM yang dapat diproses.
 */
export default function PanelVerifikasi({
  ideaCode,
  bolehVerif,
  onSukses,
}: {
  ideaCode: string
  bolehVerif: boolean
  onSukses: () => void
}) {
  const [detail, setDetail] = useState<DetailLaporan | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [galat, setGalat] = useState('')
  const [nilai, setNilai] = useState<Record<string, string>>({})
  const [jenis, setJenis] = useState<Record<string, string>>({})
  const [catatan, setCatatan] = useState('')
  const [sibuk, setSibuk] = useState<'TERVERIFIKASI' | 'KOREKSI' | null>(null)

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await ambilLaporan(ideaCode)
    if (res.ok) {
      setDetail(res.data)
      const n: Record<string, string> = {}
      const j: Record<string, string> = {}
      for (const k of res.data.saving) {
        const id = idKomponen(k)
        n[id] = String(k.nilai_terverifikasi ?? k.klaim ?? 0)
        j[id] = k.jenis ?? 'HARD'
      }
      setNilai(n)
      setJenis(j)
    } else if (res.offline) {
      setGalat('Server /api belum aktif — detail laporan belum dapat dimuat.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [ideaCode])

  useEffect(() => {
    void muat()
  }, [muat])

  const komponen = detail?.saving ?? []
  const laporan = detail?.laporan ?? null
  const bolehProses = bolehVerif && laporan?.status === 'DIKIRIM'

  const gross = useMemo(
    () => Math.round(komponen.reduce((a, k) => a + (Number(nilai[idKomponen(k)]) || 0), 0) * 100) / 100,
    [komponen, nilai],
  )
  const net = useMemo(() => {
    if (!laporan) return 0
    const biaya = Number(laporan.biaya_implementasi) + Number(laporan.biaya_rutin_tahun1)
    return Math.round((gross - biaya) * 100) / 100
  }, [gross, laporan])

  const kirim = async (keputusan: 'TERVERIFIKASI' | 'KOREKSI') => {
    if (keputusan === 'KOREKSI' && !catatan.trim()) {
      setGalat('Catatan wajib untuk keputusan KOREKSI (E-HSL-002).')
      return
    }
    if (keputusan === 'TERVERIFIKASI') {
      const salah = komponen.filter((k) => {
        const v = Number(nilai[idKomponen(k)])
        return !Number.isFinite(v) || v < 0
      })
      if (salah.length > 0) {
        setGalat(`Nilai terverifikasi harus angka ≥ 0: ${salah.map((k) => `no${k.no ?? '?'}`).join(', ')}`)
        return
      }
    }
    setSibuk(keputusan)
    setGalat('')
    const daftar =
      keputusan === 'TERVERIFIKASI'
        ? komponen.map((k) => ({
            id: k.id,
            no: k.no,
            nilai_terverifikasi: Number(nilai[idKomponen(k)]),
            jenis: jenis[idKomponen(k)] ?? 'HARD',
          }))
        : undefined
    const res = await verifikasiSaving(ideaCode, {
      keputusan,
      catatan: catatan.trim() || undefined,
      komponen: daftar,
    })
    if (res.ok) {
      toast.success(
        keputusan === 'TERVERIFIKASI'
          ? `Terverifikasi — net ${res.data.net_terverifikasi} (${JENIS_SAVING_LABEL[res.data.jenis_saving ?? ''] ?? res.data.jenis_saving ?? '—'})`
          : 'Laporan dikembalikan ke tim dengan status KOREKSI',
      )
      setCatatan('')
      await muat()
      onSukses()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — keputusan belum tersimpan.')
    } else {
      const d = (res.detail ?? {}) as Record<string, unknown>
      const daftarSalah = Array.isArray(d.salah) ? (d.salah as string[]).join('; ') : ''
      setGalat(`${res.kode}: ${res.pesan}${daftarSalah ? ` — ${daftarSalah}` : ''}`)
    }
    setSibuk(null)
  }

  if (memuat && !detail) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-500">Memuat laporan…</div>
  }
  if (!detail) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
        {galat || 'Laporan tidak ditemukan.'}
      </div>
    )
  }

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div>
        <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1A284F]">
          <span className="font-mono">{detail.ide.idea_code}</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${KELAS_STATUS_LAPORAN[detail.laporan?.status ?? 'DRAF'] ?? 'bg-slate-100 text-slate-600'}`}
          >
            {STATUS_LAPORAN[detail.laporan?.status ?? 'DRAF'] ?? 'Belum ada laporan'}
          </span>
        </p>
        <p className="mt-0.5 text-sm font-semibold text-[#1A284F]">{detail.ide.judul}</p>
      </div>

      {!detail.laporan ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-[11px] text-amber-800">
          Laporan hasil belum dibuat tim — belum ada yang dapat diverifikasi.
        </p>
      ) : (
        <>
          <p className="text-[11px] text-slate-500">
            SOP {detail.laporan.nomor_sop ?? '—'} · net klaim {detail.laporan.net_klaim ?? '—'} · biaya implementasi{' '}
            {detail.laporan.biaya_implementasi} · biaya rutin tahun 1 {detail.laporan.biaya_rutin_tahun1}
            {detail.laporan.tanpa_saving ? ' · tanpa saving (NON_FINANSIAL)' : ''}
          </p>

          {!bolehProses && (
            <p className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-[11px] text-amber-800">
              {!bolehVerif
                ? 'Verifikasi hanya untuk peran KOMITE / FINANCE (izin server saving.verifikasi).'
                : `Hanya laporan berstatus DIKIRIM yang dapat diverifikasi — status saat ini ${STATUS_LAPORAN[detail.laporan.status] ?? detail.laporan.status}.`}
            </p>
          )}

          {komponen.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead className="text-[10px] uppercase text-slate-400">
                  <tr>
                    <th className="py-1 pr-2">No</th>
                    <th className="py-1 pr-2">Komponen</th>
                    <th className="py-1 pr-2">Klaim</th>
                    <th className="py-1 pr-2">Nilai terverifikasi</th>
                    <th className="py-1 pr-2">Jenis</th>
                  </tr>
                </thead>
                <tbody>
                  {komponen.map((k) => {
                    const id = idKomponen(k)
                    return (
                      <tr key={id} className="border-t border-slate-100">
                        <td className="py-1.5 pr-2 tabular-nums text-slate-400">{k.no ?? '—'}</td>
                        <td className="py-1.5 pr-2">
                          <p className="font-semibold text-slate-700">{k.komponen}</p>
                          <p className="text-[10px] text-slate-400">{k.dasar_perhitungan}</p>
                          {k.link_data && <p className="truncate text-[10px] text-slate-400">{k.link_data}</p>}
                        </td>
                        <td className="py-1.5 pr-2 tabular-nums text-slate-600">{k.klaim}</td>
                        <td className="py-1.5 pr-2">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            disabled={!bolehProses}
                            value={nilai[id] ?? ''}
                            onChange={(e) => setNilai((snap) => ({ ...snap, [id]: e.target.value }))}
                            className={`w-32 tabular-nums ${KELAS_INPUT} disabled:bg-slate-50`}
                          />
                        </td>
                        <td className="py-1.5 pr-2">
                          <select
                            disabled={!bolehProses}
                            value={jenis[id] ?? 'HARD'}
                            onChange={(e) => setJenis((snap) => ({ ...snap, [id]: e.target.value }))}
                            className={`w-24 ${KELAS_INPUT} disabled:bg-slate-50`}
                          >
                            <option value="HARD">HARD</option>
                            <option value="SOFT">SOFT</option>
                          </select>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {bolehProses && (
            <>
              <label className="block text-[11px] text-slate-500">
                Catatan (wajib bila KOREKSI — E-HSL-002)
                <textarea
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  rows={2}
                  className={`mt-0.5 block w-full ${KELAS_INPUT}`}
                />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F4F6FC] p-3 text-xs">
                <p className="text-slate-600">
                  Pratinjau: gross terverifikasi <strong className="text-[#1A284F]">{gross}</strong> · net terverifikasi{' '}
                  <strong className="text-[#1E5C3A]">{net}</strong>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void kirim('KOREKSI')}
                    disabled={sibuk !== null}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#F1C7A8] bg-white px-3 py-2 text-[11px] font-semibold text-[#8A3B22] hover:bg-[#FBECE5] disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {sibuk === 'KOREKSI' ? 'Memproses…' : 'Minta koreksi'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void kirim('TERVERIFIKASI')}
                    disabled={sibuk !== null}
                    className={
                      sibuk !== null
                        ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-3.5 py-2 text-[11px] font-semibold text-slate-500'
                        : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1E5C3A] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-[#17492E]'
                    }
                  >
                    <Check className="h-3.5 w-3.5" />
                    {sibuk === 'TERVERIFIKASI' ? 'Memproses…' : 'Verifikasi (TERVERIFIKASI)'}
                  </button>
                </div>
              </div>
            </>
          )}

          {galat && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-800">
              <Info className="mr-1 inline h-3.5 w-3.5" />
              {galat}
            </div>
          )}
        </>
      )}
    </div>
  )
}
