import { useCallback, useEffect, useState } from 'react'
import { Info, Send } from 'lucide-react'
import { toast } from 'sonner'
import { bacaSesi } from '@/app/auth/session'
import {
  daftarKirim,
  KELAS_STATUS_KIRIM,
  kirimPojs,
  STATUS_KIRIM,
  type BatchKirim,
  type HasilKirimUnit,
  type RekapFinalRingkas,
} from '@/app/api/rekap'
import { UNIT_USAHA } from '@/app/data/unitUsaha'
import EmptyState from '@/app/components/ui/EmptyState'
import KartuBatchKirim from '@/app/pages/rekap/KartuBatchKirim'
import { KELAS_INPUT, tanggalWaktu } from '@/app/pages/rekap/konstanta'

const TAHUN_INI = new Date().getFullYear()

/**
 * Kirim ke POJS (PR-803, FR-REK-007, BR-712/BR-713): hanya rekap FINAL; batch per Unit Usaha;
 * idempoten per (tahun, unit, versi). Batch TERKIRIM = antrean siap kirim (HTTP ke POJS belum ada).
 */
export default function RekapKirimPage() {
  const sesiPengguna = bacaSesi()
  const bolehKelola = Boolean(sesiPengguna?.peran.some((p) => p === 'KOMITE' || p === 'ADMINISTRATOR'))
  const [tahun, setTahun] = useState(TAHUN_INI)
  const [unit, setUnit] = useState('')
  const [versi, setVersi] = useState('')
  const [data, setData] = useState<{ tahun: number; rekap_final: RekapFinalRingkas | null; baris: BatchKirim[] } | null>(
    null,
  )
  const [hasil, setHasil] = useState<HasilKirimUnit[] | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [sibuk, setSibuk] = useState(false)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')
  const [versiUlang, setVersiUlang] = useState(0)

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await daftarKirim(tahun)
    if (res.ok) {
      setOffline(false)
      setData(res.data)
    } else if (res.offline) {
      setOffline(true)
      setData(null)
    } else {
      setOffline(false)
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [tahun, versiUlang])

  useEffect(() => {
    void muat()
  }, [muat])

  const kirim = async () => {
    setSibuk(true)
    setGalat('')
    setHasil(null)
    const res = await kirimPojs({ tahun, unit: unit || undefined, versi: versi.trim() ? Number(versi) : undefined })
    if (res.ok) {
      setHasil(res.data.hasil)
      toast.success(`Kirim POJS diproses — ${res.data.unit_diproses} unit`)
      setVersiUlang((v) => v + 1)
    } else if (res.offline) {
      setGalat('Server /api belum aktif — kirim POJS belum diproses.')
    } else {
      const d = (res.detail ?? {}) as Record<string, unknown>
      const extra = [
        Array.isArray(d.tersedia) ? `unit tersedia: ${(d.tersedia as string[]).join(', ')}` : '',
        d.versi_terakhir !== undefined ? `versi terakhir ${String(d.versi_terakhir)}` : '',
      ]
        .filter(Boolean)
        .join(' · ')
      setGalat(`${res.kode}: ${res.pesan}${extra ? ` — ${extra}` : ''}`)
    }
    setSibuk(false)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <Send className="h-5 w-5" />
          Kirim ke POJS
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Hanya rekap <strong>FINAL</strong> yang boleh dikirim (BR-712). Batch per Unit Usaha, idempoten per (tahun,
          unit, versi): isi sama tidak menambah baris, isi berubah membuat versi baru. Status kirim mengikuti
          verifikasi POJS — Terkirim → Diverifikasi / Revisi / Ditolak (BR-713).
        </p>
      </div>

      {!bolehKelola && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          Pengiriman POJS hanya untuk <strong>KOMITE</strong> / <strong>ADMINISTRATOR</strong> (izin server
          rekap.kelola).
        </div>
      )}

      <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <label className="text-[11px] text-slate-500">
          Tahun siklus
          <select
            aria-label="Tahun siklus"
            value={tahun}
            onChange={(e) => setTahun(Number(e.target.value))}
            className={`mt-0.5 block ${KELAS_INPUT}`}
          >
            {[TAHUN_INI - 1, TAHUN_INI, TAHUN_INI + 1].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-[200px] flex-1 text-[11px] text-slate-500">
          Unit usaha (batch)
          <select
            aria-label="Unit usaha"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className={`mt-0.5 block w-full ${KELAS_INPUT}`}
          >
            <option value="">Semua unit di rekap FINAL</option>
            {UNIT_USAHA.map((u) => (
              <option key={u.uid} value={u.unit}>
                {u.unit}
              </option>
            ))}
          </select>
        </label>
        <label className="text-[11px] text-slate-500">
          Versi (opsional)
          <input
            type="number"
            min={1}
            max={999}
            value={versi}
            onChange={(e) => setVersi(e.target.value)}
            placeholder="otomatis"
            className={`mt-0.5 block w-28 tabular-nums ${KELAS_INPUT}`}
          />
        </label>
        <button
          type="button"
          onClick={() => void kirim()}
          disabled={sibuk || memuat || !bolehKelola}
          className={
            sibuk || memuat || !bolehKelola
              ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-500'
              : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#131d3b]'
          }
        >
          <Send className="h-3.5 w-3.5" />
          {sibuk ? 'Mengirim…' : 'Kirim ke POJS'}
        </button>
      </div>

      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Server /api belum aktif — daftar batch kirim belum dapat dimuat.</span>
        </div>
      )}
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      {data && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          {data.rekap_final ? (
            <div className="text-xs text-slate-600">
              <p className="flex flex-wrap items-center gap-2 font-semibold text-[#1A284F]">
                <span className="rounded-full bg-[#E6F4EE] px-2 py-0.5 text-[10px] font-bold text-[#1E5C3A]">FINAL</span>
                Rekap {data.tahun} — {data.rekap_final.jumlah_baris} baris
                <span className="font-mono text-[10px] font-normal text-slate-400">
                  rekap {data.rekap_final.id.slice(0, 8)}
                </span>
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                checksum{' '}
                <span className="font-mono" title={data.rekap_final.checksum ?? ''}>
                  {(data.rekap_final.checksum ?? '—').slice(0, 16)}…
                </span>{' '}
                · difinalkan {tanggalWaktu(data.rekap_final.difinalkan_pada)}
              </p>
            </div>
          ) : (
            <p className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-[11px] text-amber-800">
              Belum ada rekap FINAL untuk {data.tahun} — hitung &amp; finalisasi dulu di <strong>Rekap Capaian CI</strong>{' '}
              (BR-712).
            </p>
          )}
        </section>
      )}

      {hasil && hasil.length > 0 && (
        <section className="rounded-2xl border border-[#BBE0CE] bg-[#E6F4EE]/60 p-4 text-xs text-[#1E5C3A]">
          <p className="font-semibold">Hasil kirim POJS</p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead className="text-[10px] uppercase text-[#1E5C3A]/70">
                <tr>
                  <th className="py-1 pr-3">Unit usaha</th>
                  <th className="py-1 pr-3">Versi</th>
                  <th className="py-1 pr-3">Status</th>
                  <th className="py-1 pr-3 text-right">Baris</th>
                  <th className="py-1 pr-3">Checksum</th>
                  <th className="py-1 pr-3">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {hasil.map((h) => (
                  <tr key={h.unit_usaha} className="border-t border-[#BBE0CE]">
                    <td className="py-1.5 pr-3">{h.unit_usaha}</td>
                    <td className="py-1.5 pr-3">v{h.versi}</td>
                    <td className="py-1.5 pr-3">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${KELAS_STATUS_KIRIM[h.status] ?? 'bg-slate-100 text-slate-600'}`}>
                        {STATUS_KIRIM[h.status] ?? h.status}
                      </span>
                    </td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">{h.jumlah_baris}</td>
                    <td className="py-1.5 pr-3 font-mono text-[10px]" title={h.checksum}>
                      {h.checksum.slice(0, 12)}…
                    </td>
                    <td className="py-1.5 pr-3 text-[11px]">
                      {h.baru ? 'batch baru' : h.dikirim ? 'batch lama dikirim' : 'sudah terkirim — idempoten'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-bold text-[#1A284F]">Riwayat batch kirim</h2>
        {data && data.baris.length > 0 ? (
          data.baris.map((b) => (
            <KartuBatchKirim
              key={b.id}
              batch={b}
              bolehKelola={bolehKelola}
              onSukses={() => setVersiUlang((v) => v + 1)}
            />
          ))
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <EmptyState
              icon={Send}
              title={
                memuat
                  ? 'Memuat batch…'
                  : offline
                    ? 'Belum tersambung ke /api'
                    : 'Belum ada batch kirim POJS'
              }
            />
          </div>
        )}
      </section>
    </div>
  )
}
