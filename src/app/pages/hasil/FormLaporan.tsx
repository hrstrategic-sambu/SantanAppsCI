import { useMemo, useState } from 'react'
import { Plus, Save, Send, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  ASPEK_QCDSMPEI,
  CAPAIAN_TARGET,
  simpanLaporan,
  type DetailLaporan,
  type PayloadLaporan,
} from '@/app/api/laporan'
import { KELAS_INPUT } from '@/app/pages/charter/sesiKonstanta'

interface BarisKomponen {
  komponen: string
  dasar: string
  link: string
  klaim: string
}

interface BarisRealisasi {
  aspek: string
  target: string
  sebelum: string
  sesudah: string
  capaian: string
}

function awalKomponen(detail: DetailLaporan): BarisKomponen[] {
  return detail.saving.map((s) => ({
    komponen: s.komponen,
    dasar: s.dasar_perhitungan,
    link: s.link_data ?? '',
    klaim: String(s.klaim ?? 0),
  }))
}

function awalRealisasi(detail: DetailLaporan): BarisRealisasi[] {
  return detail.realisasi.map((r) => ({
    aspek: r.aspek,
    target: r.target ?? '',
    sebelum: r.sebelum ?? '',
    sesudah: r.sesudah ?? '',
    capaian: r.capaian,
  }))
}

/**
 * Form Laporan Hasil & Saving (FR-HSL-001/002, PR-601, izin `laporan.kelola`):
 * nomor SOP, penanda tanpa saving, biaya, komponen saving (klaim), realisasi QCDSMPEI.
 * SIMPAN = draf; KIRIM memvalidasi syarat BR-503 di server (`E-HSL-001` + daftar `kurang`).
 */
export default function FormLaporan({ detail, onSukses }: { detail: DetailLaporan; onSukses: () => void }) {
  const ideaCode = detail.ide.idea_code
  const [nomorSop, setNomorSop] = useState(detail.laporan?.nomor_sop ?? '')
  const [tanpaSaving, setTanpaSaving] = useState(Boolean(detail.laporan?.tanpa_saving))
  const [biayaImpl, setBiayaImpl] = useState(String(detail.laporan?.biaya_implementasi ?? 0))
  const [biayaRutin, setBiayaRutin] = useState(String(detail.laporan?.biaya_rutin_tahun1 ?? 0))
  const [komponen, setKomponen] = useState<BarisKomponen[]>(() => awalKomponen(detail))
  const [realisasi, setRealisasi] = useState<BarisRealisasi[]>(() => awalRealisasi(detail))
  const [sibuk, setSibuk] = useState<'SIMPAN' | 'KIRIM' | null>(null)
  const [galat, setGalat] = useState('')
  const [kurang, setKurang] = useState<string[]>([])

  const gross = useMemo(
    () => Math.round(komponen.reduce((a, k) => a + (Number(k.klaim) || 0), 0) * 100) / 100,
    [komponen],
  )
  const net = Math.round((gross - (Number(biayaImpl) || 0) - (Number(biayaRutin) || 0)) * 100) / 100

  const ubahKomp = (i: number, field: keyof BarisKomponen, v: string) =>
    setKomponen((arr) => arr.map((k, j) => (j === i ? { ...k, [field]: v } : k)))
  const ubahReal = (i: number, field: keyof BarisRealisasi, v: string) =>
    setRealisasi((arr) => arr.map((r, j) => (j === i ? { ...r, [field]: v } : r)))

  const kirim = async (aksi: 'SIMPAN' | 'KIRIM') => {
    setSibuk(aksi)
    setGalat('')
    setKurang([])
    const payload: PayloadLaporan = {
      aksi,
      nomor_sop: nomorSop.trim() || null,
      tanpa_saving: tanpaSaving,
      biaya_implementasi: Number(biayaImpl) || 0,
      biaya_rutin_tahun1: Number(biayaRutin) || 0,
      saving: komponen.map((k) => ({
        komponen: k.komponen.trim(),
        dasar_perhitungan: k.dasar.trim(),
        link_data: k.link.trim() || null,
        klaim: Number(k.klaim) || 0,
      })),
      realisasi: realisasi.map((r) => ({
        aspek: r.aspek,
        target: r.target.trim() || null,
        sebelum: r.sebelum.trim() || null,
        sesudah: r.sesudah.trim() || null,
        capaian: r.capaian,
      })),
    }
    const res = await simpanLaporan(ideaCode, payload)
    if (res.ok) {
      toast.success(
        aksi === 'KIRIM'
          ? `Laporan dikirim ke verifikator — net klaim ${res.data.net_klaim}`
          : `Draf laporan tersimpan — net klaim ${res.data.net_klaim}`,
      )
      onSukses()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — laporan belum tersimpan.')
    } else {
      const d = (res.detail ?? {}) as Record<string, unknown>
      const daftarKurang = Array.isArray(d.kurang) ? (d.kurang as string[]) : []
      setKurang(daftarKurang)
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setSibuk(null)
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-2 md:grid-cols-4">
        <label className="text-[11px] text-slate-500 md:col-span-2">
          No. SOP / WI
          <input
            value={nomorSop}
            onChange={(e) => setNomorSop(e.target.value)}
            placeholder="SOP-CI-012 / WI-045"
            className={`mt-0.5 block w-full ${KELAS_INPUT}`}
          />
        </label>
        <label className="text-[11px] text-slate-500">
          Biaya implementasi (Rp)
          <input
            type="number"
            min={0}
            step="any"
            value={biayaImpl}
            onChange={(e) => setBiayaImpl(e.target.value)}
            className={`mt-0.5 block w-full tabular-nums ${KELAS_INPUT}`}
          />
        </label>
        <label className="text-[11px] text-slate-500">
          Biaya rutin tahun 1 (Rp)
          <input
            type="number"
            min={0}
            step="any"
            value={biayaRutin}
            onChange={(e) => setBiayaRutin(e.target.value)}
            className={`mt-0.5 block w-full tabular-nums ${KELAS_INPUT}`}
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-[11px] text-slate-600">
        <input
          type="checkbox"
          checked={tanpaSaving}
          onChange={(e) => setTanpaSaving(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300"
        />
        Laporan tanpa saving finansial (komponen saving tidak wajib — BR-503)
      </label>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-[#1A284F]">Komponen saving ({komponen.length})</p>
          <button
            type="button"
            onClick={() => setKomponen((arr) => [...arr, { komponen: '', dasar: '', link: '', klaim: '0' }])}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-[#F4F6FC]"
          >
            <Plus className="h-3 w-3" />
            Tambah komponen
          </button>
        </div>
        {komponen.length === 0 ? (
          <p className="text-[11px] text-slate-500">Belum ada komponen saving.</p>
        ) : (
          komponen.map((k, i) => (
            <div key={i} className="grid gap-2 rounded-xl border border-slate-200 bg-white p-2.5 md:grid-cols-12">
              <div className="md:col-span-1 text-[10px] font-bold text-slate-400">#{i + 1}</div>
              <label className="text-[10px] text-slate-500 md:col-span-4">
                Komponen
                <input
                  value={k.komponen}
                  onChange={(e) => ubahKomp(i, 'komponen', e.target.value)}
                  className={`mt-0.5 block w-full ${KELAS_INPUT}`}
                />
              </label>
              <label className="text-[10px] text-slate-500 md:col-span-3">
                Dasar perhitungan
                <input
                  value={k.dasar}
                  onChange={(e) => ubahKomp(i, 'dasar', e.target.value)}
                  className={`mt-0.5 block w-full ${KELAS_INPUT}`}
                />
              </label>
              <label className="text-[10px] text-slate-500 md:col-span-2">
                Link data
                <input
                  value={k.link}
                  onChange={(e) => ubahKomp(i, 'link', e.target.value)}
                  placeholder="https://…"
                  className={`mt-0.5 block w-full ${KELAS_INPUT}`}
                />
              </label>
              <label className="text-[10px] text-slate-500 md:col-span-2">
                Klaim (Rp)
                <div className="mt-0.5 flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={k.klaim}
                    onChange={(e) => ubahKomp(i, 'klaim', e.target.value)}
                    className={`block w-full tabular-nums ${KELAS_INPUT}`}
                  />
                  <button
                    type="button"
                    aria-label={`Hapus komponen ${i + 1}`}
                    onClick={() => setKomponen((arr) => arr.filter((_, j) => j !== i))}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-[#FBECE5] hover:text-[#8A3B22]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </label>
            </div>
          ))
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-[#1A284F]">Realisasi target QCDSMPEI ({realisasi.length})</p>
          <button
            type="button"
            onClick={() =>
              setRealisasi((arr) => [...arr, { aspek: 'QUALITY', target: '', sebelum: '', sesudah: '', capaian: 'TERCAPAI' }])
            }
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-[#F4F6FC]"
          >
            <Plus className="h-3 w-3" />
            Tambah aspek
          </button>
        </div>
        {realisasi.length === 0 ? (
          <p className="text-[11px] text-slate-500">Belum ada realisasi target (minimal 1 aspek untuk kirim).</p>
        ) : (
          realisasi.map((r, i) => (
            <div key={i} className="grid gap-2 rounded-xl border border-slate-200 bg-white p-2.5 md:grid-cols-12">
              <label className="text-[10px] text-slate-500 md:col-span-2">
                Aspek
                <select
                  value={r.aspek}
                  onChange={(e) => ubahReal(i, 'aspek', e.target.value)}
                  className={`mt-0.5 block w-full ${KELAS_INPUT}`}
                >
                  {ASPEK_QCDSMPEI.map((a) => (
                    <option key={a.kode} value={a.kode}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[10px] text-slate-500 md:col-span-3">
                Target
                <input
                  value={r.target}
                  onChange={(e) => ubahReal(i, 'target', e.target.value)}
                  className={`mt-0.5 block w-full ${KELAS_INPUT}`}
                />
              </label>
              <label className="text-[10px] text-slate-500 md:col-span-2">
                Sebelum
                <input
                  value={r.sebelum}
                  onChange={(e) => ubahReal(i, 'sebelum', e.target.value)}
                  className={`mt-0.5 block w-full ${KELAS_INPUT}`}
                />
              </label>
              <label className="text-[10px] text-slate-500 md:col-span-2">
                Sesudah
                <input
                  value={r.sesudah}
                  onChange={(e) => ubahReal(i, 'sesudah', e.target.value)}
                  className={`mt-0.5 block w-full ${KELAS_INPUT}`}
                />
              </label>
              <label className="text-[10px] text-slate-500 md:col-span-2">
                Capaian
                <select
                  value={r.capaian}
                  onChange={(e) => ubahReal(i, 'capaian', e.target.value)}
                  className={`mt-0.5 block w-full ${KELAS_INPUT}`}
                >
                  {CAPAIAN_TARGET.map((c) => (
                    <option key={c.kode} value={c.kode}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-end md:col-span-1">
                <button
                  type="button"
                  aria-label={`Hapus realisasi ${i + 1}`}
                  onClick={() => setRealisasi((arr) => arr.filter((_, j) => j !== i))}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-[#FBECE5] hover:text-[#8A3B22]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F4F6FC] p-3 text-xs">
        <p className="text-slate-600">
          Gross klaim <strong className="text-[#1A284F]">{gross}</strong> · biaya{' '}
          {(Number(biayaImpl) || 0) + (Number(biayaRutin) || 0)} · Net klaim{' '}
          <strong className="text-[#1A284F]">{net}</strong>
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void kirim('SIMPAN')}
            disabled={sibuk !== null}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-[11px] font-semibold text-slate-600 hover:bg-[#F4F6FC] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {sibuk === 'SIMPAN' ? 'Menyimpan…' : 'Simpan draf'}
          </button>
          <button
            type="button"
            onClick={() => void kirim('KIRIM')}
            disabled={sibuk !== null}
            className={
              sibuk !== null
                ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-3.5 py-2 text-[11px] font-semibold text-slate-500'
                : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1E5C3A] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-[#17492E]'
            }
          >
            <Send className="h-3.5 w-3.5" />
            {sibuk === 'KIRIM' ? 'Mengirim…' : 'Kirim laporan'}
          </button>
        </div>
      </div>

      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-800">
          <p>{galat}</p>
          {kurang.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-[11px]">
              {kurang.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
