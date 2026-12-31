import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ClipboardCheck, History, X } from 'lucide-react'
import type { HasilNilai } from '@/app/api/penilaian'
import GateKriteria from '@/app/pages/penilaian/GateKriteria'
import HasilPenilaian from '@/app/pages/penilaian/HasilPenilaian'
import RincianIde from '@/app/pages/penilaian/RincianIde'
import SkorAspek from '@/app/pages/penilaian/SkorAspek'
import { AMBANG_REVISI, KATEGORI_SAH, LABEL_REKOMENDASI, tanggalDDMMYYYY } from '@/app/pages/penilaian/konstanta'
import { usePenilaianForm } from '@/app/pages/penilaian/usePenilaianForm'
import { cn } from '@/app/utils/cn'

function Kartu({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <h3 className="border-b border-slate-200 px-5 py-3 text-xs font-bold uppercase tracking-wide text-[#17294f]">{judul}</h3>
      <div className="p-5">{children}</div>
    </section>
  )
}

/** Layar Penilaian Ideation: identitas ide → validasi → skoring → keputusan → konfirmasi simpan. */
export default function FormPenilaian({ ideaCode, onKembali, onSelesai }: {
  ideaCode: string
  onKembali: () => void
  onSelesai: (hasil: HasilNilai, demo: boolean) => void
}) {
  const f = usePenilaianForm(ideaCode, onSelesai)
  const [konfirmasi, setKonfirmasi] = useState(false)

  if (f.memuat) return <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Memuat rincian ide…</div>
  if (f.hasil) return <HasilPenilaian hasil={f.hasil} onKembali={onKembali} />
  if (!f.rincian) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
        {f.galat || 'Rincian ide tidak tersedia.'}
        <button type="button" onClick={onKembali} className="ml-2 font-semibold underline">Kembali</button>
      </div>
    )
  }

  const status = f.gugur ? 'TIDAK_DIREKOMENDASIKAN' : f.rekomendasi
  const labelStatus = status ? LABEL_REKOMENDASI[status].toUpperCase() : 'BELUM LENGKAP'
  const kategoriWajib = f.nilaiLokal !== null && f.nilaiLokal >= AMBANG_REVISI
  const ringkas = f.gugur ? `${labelStatus} (GUGUR)` : `${labelStatus}${f.nilaiLokal !== null ? ` (${f.nilaiLokal})` : ''}`

  return (
    <div className="space-y-4 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={onKembali} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#1A284F]"><ArrowLeft className="h-3.5 w-3.5" />Kembali ke daftar</button>
        {f.demo && <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">DATA DUMMY</span>}
      </div>

      <RincianIde ide={f.rincian.ide} target={f.rincian.target} dokumentasi={f.rincian.dokumentasi} />

      {f.rincian.penilaian && (
        <section className="rounded-2xl border border-[#BAE0F5] bg-[#EAF5FC] p-4">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-[#0369A1]"><History className="h-4 w-4" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-wide text-[#0C4A6E]">Riwayat penilaian terakhir</p>
              <div className="mt-2 grid grid-cols-2 gap-3 text-xs sm:grid-cols-5">
                <div><p className="text-slate-500">Dinilai</p><p className="mt-0.5 font-semibold text-slate-800">{tanggalDDMMYYYY(f.rincian.penilaian.tanggal_dinilai)}</p></div>
                <div><p className="text-slate-500">Reviewer</p><p className="mt-0.5 truncate font-semibold text-slate-800">{f.rincian.penilaian.reviewer_nama}</p></div>
                <div><p className="text-slate-500">Hasil validasi</p><p className="mt-0.5 font-semibold text-slate-800">{f.rincian.penilaian.hasil_tahap_1 === 'GUGUR' ? 'Gugur' : 'Lolos'}</p></div>
                <div><p className="text-slate-500">Nilai</p><p className="mt-0.5 font-semibold tabular-nums text-slate-800">{f.rincian.penilaian.nilai ?? '—'}</p></div>
                <div><p className="text-slate-500">Status</p><p className="mt-0.5 font-semibold text-slate-800">{LABEL_REKOMENDASI[f.rincian.penilaian.status_rekomendasi] ?? f.rincian.penilaian.status_rekomendasi}</p></div>
              </div>
              <p className="mt-3 text-[11px] text-[#0C4A6E]">Isian di bawah memuat penilaian terakhir. Menyimpan penilaian baru akan menggantikan data ini.</p>
            </div>
          </div>
        </section>
      )}

      <Kartu judul="Bagian I · Kriteria gugur">
        <GateKriteria kriteria={f.rincian.kriteria_gugur} jawaban={f.jawaban} catatan={f.catatanGate} onJawab={f.jawabGate} onCatatan={f.catatGate} />
        <div className={cn('mt-2 rounded-xl px-4 py-3 text-xs font-bold uppercase', f.gugur ? 'bg-[#FBEDED] text-[#9B3434]' : 'bg-[#E6EDF8] text-[#17294f]')}>
          {f.gugur ? 'Gugur - tidak lanjut skoring' : 'Lolos ke tahap skoring'}
        </div>
      </Kartu>

      {!f.gugur && (
        <Kartu judul="Bagian II · Skoring (1–5)">
          <SkorAspek kriteria={f.rincian.kriteria_skor} skor={f.skor} catatan={f.catatanSkor} onSkor={f.beriSkor} onCatatan={f.catatSkor} />
          <p className="mt-2 flex items-baseline gap-3 text-xs text-slate-500">Nilai akhir <span className="text-3xl font-extrabold tabular-nums text-[#17294f]">{f.nilaiLokal ?? '—'}</span>/ 100</p>
        </Kartu>
      )}

      <Kartu judul="Bagian III · Keputusan">
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-medium text-slate-500">Kategori project {kategoriWajib ? '(wajib)' : '(opsional)'}</p>
            <div className="inline-flex overflow-hidden rounded-lg border border-slate-200">
              {KATEGORI_SAH.map((k) => (
                <button key={k} type="button" disabled={f.gugur} onClick={() => f.setKategori(k)} aria-pressed={f.kategori === k} className={cn('w-[66px] border-r border-slate-200 py-2 text-xs font-bold last:border-r-0 disabled:cursor-not-allowed disabled:opacity-50', f.kategori === k ? 'bg-[#1E376D] text-white' : 'bg-white text-slate-700 hover:bg-slate-50')}>{k}</button>
              ))}
            </div>
          </div>
          <label className="block text-xs font-medium text-slate-500">Nama reviewer<input value={f.reviewer} readOnly className="mt-2 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800" /></label>
          <div><p className="mb-2 text-xs font-medium text-slate-500">Status rekomendasi</p><div className="rounded-xl bg-[#E6EDF8] px-3 py-3 text-sm font-bold text-[#17294f]">{labelStatus}</div></div>
        </div>
      </Kartu>

      {f.galat && <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">{f.galat}</div>}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-8px_24px_#17294f12] backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <p className="text-xs text-slate-500">Siap disimpan · {ringkas}</p>
          <button type="button" onClick={() => f.validasi() && setKonfirmasi(true)} disabled={f.memproses} className="rounded-xl bg-[#1E376D] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#162a54] disabled:opacity-60">Simpan penilaian</button>
        </div>
      </div>

      {konfirmasi && createPortal(
        <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-labelledby="judul-konfirmasi-nilai">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#E6EDF8] text-[#1E376D]"><ClipboardCheck className="h-5 w-5" /></span>
              <button type="button" onClick={() => setKonfirmasi(false)} aria-label="Tutup" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </div>
            <h2 id="judul-konfirmasi-nilai" className="mt-4 text-lg font-bold text-[#17294f]">{f.rincian.penilaian ? 'Ganti penilaian terakhir?' : 'Simpan penilaian?'}</h2>
            <p className="mt-2 text-sm text-slate-600">{ideaCode} akan disimpan sebagai <strong>{ringkas}</strong>{f.kategori && !f.gugur ? ` dengan kategori ${f.kategori}` : ''}.{f.rincian.penilaian ? ' Data penilaian terakhir akan digantikan.' : ''}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setKonfirmasi(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">Batal</button>
              <button type="button" disabled={f.memproses} onClick={() => void f.kirim().finally(() => setKonfirmasi(false))} className="rounded-xl bg-[#1E376D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#162a54] disabled:opacity-60">{f.memproses ? 'Menyimpan…' : 'Ya, simpan'}</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
