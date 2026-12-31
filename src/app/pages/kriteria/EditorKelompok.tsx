import { useState } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { simpanKriteriaAkhir, TAHAP_DMAIC, type KriteriaAkhir } from '@/app/api/kriteria'
import { KELAS_INPUT } from '@/app/pages/charter/sesiKonstanta'

interface Baris {
  kode: string
  tahap: string
  urutan: string
  nama: string
  bobot: string
}

function awalDari(items: KriteriaAkhir[]): Baris[] {
  return items.map((k) => ({
    kode: k.kode,
    tahap: k.tahap,
    urutan: String(k.urutan),
    nama: k.nama,
    bobot: String(Number(k.bobot)),
  }))
}

/**
 * Editor item penilaian akhir satu kelompok (FR-SET-004, BR-406, izin `kriteria.kelola`).
 * Mengganti SELURUH item kelompok sekaligus; server menolak bila Σ bobot ≠ 1,00 (RPC atomik).
 */
export default function EditorKelompok({
  kelompok,
  target,
  items,
  bolehKelola,
  onSukses,
}: {
  kelompok: 'SS' | 'QCC_QCP'
  target: number
  items: KriteriaAkhir[]
  bolehKelola: boolean
  onSukses: () => void
}) {
  const [baris, setBaris] = useState<Baris[]>(() => awalDari(items))
  const [sibuk, setSibuk] = useState(false)
  const [galat, setGalat] = useState('')

  const total = Math.round(baris.reduce((a, b) => a + (Number(b.bobot) || 0), 0) * 10000) / 10000
  const totalSah = Math.abs(total - 1) <= 0.0001
  const dmaic = kelompok === 'QCC_QCP'
  const kelasInput = `${KELAS_INPUT} disabled:bg-slate-50`

  const ubah = (i: number, field: keyof Baris, v: string) =>
    setBaris((arr) => arr.map((b, j) => (j === i ? { ...b, [field]: v } : b)))
  const tambah = () =>
    setBaris((arr) => [
      ...arr,
      { kode: '', tahap: dmaic ? 'DEFINE' : '', urutan: String(arr.length + 1), nama: '', bobot: '' },
    ])

  const simpan = async () => {
    if (baris.length === 0) {
      setGalat('Tambahkan minimal 1 item sebelum menyimpan.')
      return
    }
    if (!totalSah) {
      setGalat(`Σ bobot harus 1,00 (BR-406) — saat ini ${total}. Sesuaikan bobot agar total tepat 1,00.`)
      return
    }
    setSibuk(true)
    setGalat('')
    const kirim = baris.map((b, i) => ({
      kode: b.kode.trim().toUpperCase(),
      tahap: b.tahap.trim().toUpperCase(),
      urutan: Number(b.urutan) || i + 1,
      nama: b.nama.trim(),
      bobot: Number(b.bobot),
    }))
    const res = await simpanKriteriaAkhir(kelompok, kirim)
    if (res.ok) {
      toast.success(`Kriteria ${res.data.kelompok} disimpan — ${res.data.jumlah} item, Σ bobot ${res.data.total_bobot}`)
      onSukses()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — kriteria belum tersimpan.')
    } else {
      const d = (res.detail ?? {}) as Record<string, unknown>
      const daftar = Array.isArray(d.salah) ? (d.salah as string[]).join('; ') : ''
      setGalat(`${res.kode}: ${res.pesan}${daftar ? ` — ${daftar}` : ''}`)
    }
    setSibuk(false)
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-slate-500">
          Item <strong>{baris.length}</strong>/{target} · Σ bobot{' '}
          <strong className={totalSah ? 'text-[#1E5C3A]' : 'text-[#8A5A17]'}>{total}</strong>
          {totalSah ? ' ✓' : ' (harus 1,00)'}
        </p>
        {bolehKelola && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={tambah}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-[#F4F6FC]"
            >
              <Plus className="h-3 w-3" />
              Tambah item
            </button>
            <button
              type="button"
              onClick={() => void simpan()}
              disabled={sibuk}
              className={
                sibuk
                  ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-500'
                  : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#131d3b]'
              }
            >
              <Save className="h-3.5 w-3.5" />
              {sibuk ? 'Menyimpan…' : `Simpan kriteria ${kelompok}`}
            </button>
          </div>
        )}
      </div>

      {baris.length === 0 ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-[11px] text-amber-800">
          Belum ada item {kelompok}.{' '}
          {bolehKelola
            ? 'Tekan Tambah item lalu isi kode, tahap, nama, dan bobot (Σ bobot = 1,00).'
            : 'Komite/Administrator belum mengisi kriteria kelompok ini.'}
        </p>
      ) : (
        baris.map((b, i) => (
          <div key={i} className="grid gap-2 rounded-xl border border-slate-200 bg-white p-2.5 md:grid-cols-12">
            <label className="text-[10px] text-slate-500 md:col-span-1">
              Urut
              <input
                type="number"
                min={1}
                max={99}
                disabled={!bolehKelola}
                value={b.urutan}
                onChange={(e) => ubah(i, 'urutan', e.target.value)}
                className={`mt-0.5 block w-full tabular-nums ${kelasInput}`}
              />
            </label>
            <label className="text-[10px] text-slate-500 md:col-span-2">
              Tahap / grup
              {dmaic ? (
                <select
                  disabled={!bolehKelola}
                  value={b.tahap}
                  onChange={(e) => ubah(i, 'tahap', e.target.value)}
                  className={`mt-0.5 block w-full ${kelasInput}`}
                >
                  {TAHAP_DMAIC.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  disabled={!bolehKelola}
                  value={b.tahap}
                  onChange={(e) => ubah(i, 'tahap', e.target.value)}
                  className={`mt-0.5 block w-full ${kelasInput}`}
                />
              )}
            </label>
            <label className="text-[10px] text-slate-500 md:col-span-2">
              Kode
              <input
                disabled={!bolehKelola}
                value={b.kode}
                onChange={(e) => ubah(i, 'kode', e.target.value.toUpperCase())}
                className={`mt-0.5 block w-full font-mono ${kelasInput}`}
              />
            </label>
            <label className="text-[10px] text-slate-500 md:col-span-4">
              Nama item
              <input
                disabled={!bolehKelola}
                value={b.nama}
                onChange={(e) => ubah(i, 'nama', e.target.value)}
                className={`mt-0.5 block w-full ${kelasInput}`}
              />
            </label>
            <label className="text-[10px] text-slate-500 md:col-span-2">
              Bobot (0–1)
              <div className="mt-0.5 flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={1}
                  step="0.0001"
                  disabled={!bolehKelola}
                  value={b.bobot}
                  onChange={(e) => ubah(i, 'bobot', e.target.value)}
                  className={`block w-full tabular-nums ${kelasInput}`}
                />
                {bolehKelola && (
                  <button
                    type="button"
                    aria-label={`Hapus item ${i + 1}`}
                    onClick={() => setBaris((arr) => arr.filter((_, j) => j !== i))}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-[#FBECE5] hover:text-[#8A3B22]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </label>
          </div>
        ))
      )}

      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-800">{galat}</div>
      )}
    </div>
  )
}
