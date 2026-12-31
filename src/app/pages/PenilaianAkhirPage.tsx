import { useState } from 'react'
import { ClipboardCheck, Info, Search } from 'lucide-react'
import { bacaSesi } from '@/app/auth/session'
import { detailPenilaianAkhir, KELAS_BAND, LABEL_BAND, type DetailPenilaianAkhir } from '@/app/api/penilaianAkhir'
import FormPenilaianAkhir from '@/app/pages/charter/FormPenilaianAkhir'
import { KELAS_INPUT, tanggalPendek } from '@/app/pages/charter/sesiKonstanta'

/**
 * Penilaian Akhir (PR-504/PR-505, FR-AKH-001/FR-AKH-003): buka berdasarkan IDEA CODE → kriteria
 * kelompok (SS / QCC-QCP) + rata skor panelis → form nilai item konsensus Komite → NILAI AKHIR
 * + band poin (BR-408). Butuh `master_kriteria_akhir` terisi (FR-SET-004).
 */
export default function PenilaianAkhirPage() {
  const sesiPengguna = bacaSesi()
  const bolehKelola = Boolean(sesiPengguna?.peran.some((p) => p === 'KOMITE'))
  const [kode, setKode] = useState('')
  const [detail, setDetail] = useState<DetailPenilaianAkhir | null>(null)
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
    const res = await detailPenilaianAkhir(target)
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
          Penilaian Akhir
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Setelah proyek SELESAI: SS memakai 9 item (4 grup), QCC/QCP 11 item DMAIC (BR-406). Komite menetapkan nilai
          akhir konsensus; band poin dihitung dari ambang pada Standar Poin (BR-408). Nilai akhir pertama memerlukan
          sesi PENILAIAN_AKHIR yang sudah dijadwalkan (BR-409).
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
          <span>Server /api belum aktif — penilaian akhir belum dapat dimuat.</span>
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
                    {detail.ide.kategori_project ?? '—'} · kelompok {detail.kelompok}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    proyek {detail.ide.status ?? '—'}
                  </span>
                </p>
                <p className="mt-1 text-sm font-semibold text-[#1A284F]">{detail.ide.judul}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Pengusul {detail.ide.nik} · tahun siklus {detail.ide.tahun_siklus}
                </p>
              </div>
              {detail.penilaian && (
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-wide text-slate-400">Nilai akhir</p>
                  <p className="text-xl font-bold text-[#1A284F]">{detail.penilaian.nilai_akhir}</p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${KELAS_BAND[detail.penilaian.band_poin] ?? 'bg-slate-100 text-slate-600'}`}
                  >
                    {LABEL_BAND[detail.penilaian.band_poin] ?? detail.penilaian.band_poin}
                  </span>
                  <p className="mt-1 text-[10px] text-slate-400">
                    ditetapkan {tanggalPendek(detail.penilaian.ditetapkan_pada)} oleh{' '}
                    {detail.penilaian.ditetapkan_oleh}
                  </p>
                </div>
              )}
            </div>
            {detail.penilaian?.catatan && (
              <p className="mt-2 rounded-xl bg-[#F4F6FC] p-2 text-[11px] text-slate-600">
                Catatan: {detail.penilaian.catatan}
              </p>
            )}
            <p className="mt-2 text-[11px] text-slate-500">
              Sesi penilaian akhir: {detail.sesi.length > 0 ? `${detail.sesi.length} sesi` : 'belum dijadwalkan'} ·{' '}
              {detail.kriteria.length} kriteria aktif
            </p>
          </section>

          {detail.kriteria_kosong ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
              <strong>Kriteria penilaian akhir belum diisi.</strong> Tabel <code>master_kriteria_akhir</code> sengaja
              kosong sampai item &amp; bobot kelompok {detail.kelompok} dimuat dari sheet E-SANTAN (SS 9 item / QCC-QCP
              11 item DMAIC) lewat layar Referensi → Kriteria Charter &amp; Akhir (FR-SET-004). Tanpa kriteria, nilai
              akhir belum dapat ditetapkan.
            </div>
          ) : bolehKelola ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-1 text-sm font-bold text-[#1A284F]">Tetapkan nilai akhir konsensus</h2>
              <p className="mb-3 text-[11px] text-slate-500">
                Nilai item 0–100 tiap kriteria; bila dikosongkan server menolak dengan daftar item yang belum dinilai.
                NILAI AKHIR = Σ nilai item; band poin dihitung server. Semua perubahan tercatat di audit trail.
              </p>
              <FormPenilaianAkhir
                key={`${detail.ide.idea_code}-${detail.penilaian?.ditetapkan_pada ?? 'baru'}-${detail.kriteria.length}`}
                detail={detail}
                onSukses={() => void muat(detail.ide.idea_code)}
              />
            </section>
          ) : (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
              Penetapan nilai akhir hanya untuk peran <strong>KOMITE</strong> (izin server{' '}
              <code>penilaian_akhir.kelola</code>).
            </div>
          )}
        </>
      )}
    </div>
  )
}
