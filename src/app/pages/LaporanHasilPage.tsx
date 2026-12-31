import { useState } from 'react'
import { ClipboardCheck, Info, Search } from 'lucide-react'
import { bacaSesi } from '@/app/auth/session'
import { ambilLaporan, KELAS_STATUS_LAPORAN, STATUS_LAPORAN, type DetailLaporan } from '@/app/api/laporan'
import FormLaporan from '@/app/pages/hasil/FormLaporan'
import { KELAS_INPUT } from '@/app/pages/charter/sesiKonstanta'
import { LABEL_BAND } from '@/app/api/penilaianAkhir'

/**
 * Laporan Hasil & Saving (PR-601, FR-HSL-001/FR-HSL-002): buka berdasarkan IDEA CODE → status
 * laporan (DRAF → DIKIRIM → TERVERIFIKASI | KOREKSI), angka klaim & terverifikasi, form laporan
 * (tim). Terbuka setelah nilai akhir tersimpan dan proyek SELESAI (BR-501).
 */
export default function LaporanHasilPage() {
  const sesiPengguna = bacaSesi()
  const bolehKelola = Boolean(sesiPengguna?.peran.some((p) => p === 'PIC_DEPARTEMEN' || p === 'CI_ADVOCATE' || p === 'KOMITE'))
  const [kode, setKode] = useState('')
  const [detail, setDetail] = useState<DetailLaporan | null>(null)
  const [memuat, setMemuat] = useState(false)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')

  const muat = async (ideaCode?: string) => {
    const target = (ideaCode ?? kode).trim().toUpperCase()
    if (!target) {
      setGalat('Isi IDEA CODE terlebih dahulu.')
      return
    }
    setMemuat(true)
    setGalat('')
    setOffline(false)
    const res = await ambilLaporan(target)
    if (res.ok) setDetail(res.data)
    else if (res.offline) {
      setOffline(true)
      setDetail(null)
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
      setDetail(null)
    }
    setMemuat(false)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <ClipboardCheck className="h-5 w-5" />
          Laporan Hasil
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Status: DRAF → DIKIRIM → (TERVERIFIKASI | KOREKSI). Laporan DIKIRIM tidak dapat diubah tim; TERVERIFIKASI
          terkunci. Syarat kirim (BR-503): No. SOP/WI, minimal 1 realisasi target (sebelum &amp; sesudah), komponen
          saving (dasar perhitungan + link data) kecuali tanpa saving.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <input
          aria-label="IDEA CODE"
          value={kode}
          onChange={(e) => setKode(e.target.value.toUpperCase())}
          placeholder="ID-2026-DEPT-001"
          className={`w-56 font-mono ${KELAS_INPUT}`}
        />
        <button
          type="button"
          onClick={() => void muat()}
          disabled={memuat}
          className={
            memuat
              ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-500'
              : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
          }
        >
          <Search className="h-3.5 w-3.5" />
          {memuat ? 'Memuat…' : 'Muat'}
        </button>
      </div>

      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Server /api belum aktif — laporan hasil belum dapat dimuat.</span>
        </div>
      )}
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      {detail && (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1A284F]">
                  <span className="font-mono">{detail.ide.idea_code}</span>
                  <span className="rounded-full bg-[#EAEFF9] px-2 py-0.5 text-[10px] font-semibold text-[#1E3A6E]">
                    {detail.ide.kategori_project ?? '—'}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    proyek {detail.ide.status ?? '—'}
                  </span>
                </p>
                <p className="mt-1 text-sm font-semibold text-[#1A284F]">{detail.ide.judul}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {detail.penilaian_akhir
                    ? `Nilai akhir ${Number(detail.penilaian_akhir.nilai_akhir)} — ${LABEL_BAND[detail.penilaian_akhir.band_poin] ?? detail.penilaian_akhir.band_poin}`
                    : 'Nilai akhir belum ditetapkan'}
                </p>
              </div>
              <div className="text-right">
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${KELAS_STATUS_LAPORAN[detail.laporan?.status ?? 'DRAF'] ?? 'bg-slate-100 text-slate-600'}`}
                >
                  {STATUS_LAPORAN[detail.laporan?.status ?? 'DRAF'] ?? 'Belum ada laporan'}
                </span>
                <p className="mt-1 text-[10px] text-slate-500">
                  {detail.siap_kirim
                    ? 'Syarat buka terpenuhi (nilai akhir + proyek SELESAI)'
                    : 'Belum siap kirim (BR-501)'}
                </p>
              </div>
            </div>
          </section>

          {detail.laporan && (
            <section className="grid gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Gross klaim</p>
                <p className="text-sm font-bold text-[#1A284F]">{detail.laporan.gross_klaim ?? '—'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Net klaim</p>
                <p className="text-sm font-bold text-[#1A284F]">{detail.laporan.net_klaim ?? '—'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Gross terverifikasi</p>
                <p className="text-sm font-bold text-[#1E5C3A]">{detail.laporan.gross_terverifikasi ?? '—'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Net terverifikasi</p>
                <p className="text-sm font-bold text-[#1E5C3A]">{detail.laporan.net_terverifikasi ?? '—'}</p>
              </div>
              <div className="sm:col-span-2 lg:col-span-4 text-[11px] text-slate-500">
                {detail.laporan.jenis_saving ? `Jenis saving: ${detail.laporan.jenis_saving}. ` : ''}
                {detail.laporan.dikirim_pada ? `Dikirim ${detail.laporan.dikirim_pada.slice(0, 16).replace('T', ' ')} oleh ${detail.laporan.dikirim_oleh ?? '—'}. ` : ''}
                {detail.laporan.diverifikasi_pada
                  ? `Diverifikasi ${detail.laporan.diverifikasi_pada.slice(0, 16).replace('T', ' ')} oleh ${detail.laporan.diverifikasi_oleh ?? '—'}.`
                  : ''}
              </div>
              {detail.laporan.catatan_verifikasi && (
                <p className="sm:col-span-2 lg:col-span-4 rounded-xl bg-[#FBECE5]/60 p-2 text-[11px] text-[#8A3B22]">
                  Catatan verifikator: {detail.laporan.catatan_verifikasi}
                </p>
              )}
            </section>
          )}

          {!detail.boleh_ubah ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
              Laporan berstatus <strong>{STATUS_LAPORAN[detail.laporan?.status ?? ''] ?? detail.laporan?.status}</strong>{' '}
              — tidak dapat diubah tim (FR-HSL-001).{' '}
              {detail.laporan?.status === 'KOREKSI'
                ? 'Status KOREKSI dapat diperbaiki lewat endpoint kirim ulang; hubungi Komite bila perlu dibuka kembali.'
                : detail.laporan?.status === 'TERVERIFIKASI'
                  ? 'Laporan TERVERIFIKASI terkunci permanen.'
                  : 'Menunggu verifikasi Komite/FINANCE (FR-HSL-003).'}
            </div>
          ) : !bolehKelola ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
              Pengisian laporan hanya untuk <strong>PIC_DEPARTEMEN</strong> / <strong>CI_ADVOCATE</strong> /{' '}
              <strong>KOMITE</strong> (izin server laporan.kelola).
            </div>
          ) : (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-1 text-sm font-bold text-[#1A284F]">Form laporan hasil &amp; saving</h2>
              <p className="mb-3 text-[11px] text-slate-500">
                Simpan sebagai draf atau kirim ke verifikator. Semua perubahan tercatat di audit trail (rollback bila
                audit gagal). Server menghitung Gross/Net Klaim otomatis (BR-504).
              </p>
              <FormLaporan
                key={`${detail.ide.idea_code}-${detail.laporan?.id ?? 'baru'}-${detail.laporan?.status ?? ''}`}
                detail={detail}
                onSukses={() => void muat(detail.ide.idea_code)}
              />
            </section>
          )}
        </>
      )}
    </div>
  )
}
