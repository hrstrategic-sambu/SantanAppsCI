import { useCallback, useEffect, useState } from 'react'
import { Info, ShieldCheck } from 'lucide-react'
import { bacaSesi } from '@/app/auth/session'
import {
  daftarVerifikasi,
  ideDariVerifikasi,
  JENIS_SAVING_LABEL,
  KELAS_STATUS_LAPORAN,
  STATUS_LAPORAN,
  type VerifikasiBaris,
} from '@/app/api/laporan'
import EmptyState from '@/app/components/ui/EmptyState'
import PanelVerifikasi from '@/app/pages/hasil/PanelVerifikasi'
import { KELAS_INPUT } from '@/app/pages/charter/sesiKonstanta'

/**
 * Verifikasi Saving (PR-602, FR-HSL-003…005): antrean laporan DIKIRIM/KOREKSI/TERVERIFIKASI;
 * KOMITE/FINANCE mengisi nilai terverifikasi + jenis (HARD/SOFT) tiap komponen → keputusan
 * TERVERIFIKASI atau KOREKSI (catatan wajib). Izin `saving.verifikasi`.
 */
export default function VerifikasiSavingPage() {
  const sesiPengguna = bacaSesi()
  const bolehVerif = Boolean(sesiPengguna?.peran.some((p) => p === 'KOMITE' || p === 'FINANCE'))
  const [daftar, setDaftar] = useState<VerifikasiBaris[] | null>(null)
  const [status, setStatus] = useState('')
  const [terpilih, setTerpilih] = useState<string | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')
  const [versi, setVersi] = useState(0)

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await daftarVerifikasi({ status: status || undefined })
    if (res.ok) {
      setOffline(false)
      setDaftar(res.data.baris)
    } else if (res.offline) {
      setOffline(true)
      setDaftar(null)
    } else {
      setOffline(false)
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [status, versi])

  useEffect(() => {
    void muat()
  }, [muat])

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <ShieldCheck className="h-5 w-5" />
          Verifikasi Saving
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          KOMITE / FINANCE memverifikasi laporan berstatus DIKIRIM: isi nilai terverifikasi + jenis (HARD/SOFT) tiap
          komponen → TERVERIFIKASI, atau minta KOREKSI dengan catatan wajib (E-HSL-002). Net Terverifikasi = Σ nilai
          terverifikasi − biaya implementasi − biaya rutin tahun 1 (BR-504); jenis saving mengikuti BR-506.
        </p>
      </div>

      {!bolehVerif && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          Layar verifikasi hanya untuk peran <strong>KOMITE</strong> / <strong>FINANCE</strong> (izin server
          saving.verifikasi).
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <select aria-label="Filter status" value={status} onChange={(e) => setStatus(e.target.value)} className={KELAS_INPUT}>
          <option value="">Semua status (DIKIRIM/KOREKSI/TERVERIFIKASI)</option>
          <option value="DIKIRIM">Dikirim — butuh verifikasi</option>
          <option value="KOREKSI">Koreksi — menunggu tim</option>
          <option value="TERVERIFIKASI">Terverifikasi</option>
        </select>
        <button
          type="button"
          onClick={() => setVersi((v) => v + 1)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 hover:bg-[#F4F6FC]"
        >
          Muat ulang
        </button>
      </div>

      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Server /api belum aktif — antrean verifikasi belum dapat dimuat.</span>
        </div>
      )}
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      {daftar && daftar.length > 0 ? (
        <div className="space-y-2">
          {daftar.map((b) => {
            const ide = ideDariVerifikasi(b.ide)
            const kode = ide?.idea_code ?? ''
            return (
              <div
                key={b.id}
                className={`rounded-2xl border p-3 shadow-sm ${
                  terpilih === kode ? 'border-[#1A284F]/40 bg-[#F4F6FC]/70' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1A284F]">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${KELAS_STATUS_LAPORAN[b.status] ?? 'bg-slate-100 text-slate-600'}`}>
                        {STATUS_LAPORAN[b.status] ?? b.status}
                      </span>
                      <span className="font-mono">{kode || '—'}</span>
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-600">{ide?.judul ?? 'Ide tidak ditemukan'}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      SOP {b.nomor_sop ?? '—'} · klaim {b.net_klaim ?? '—'} · terverifikasi {b.net_terverifikasi ?? '—'}
                      {b.jenis_saving ? ` · ${JENIS_SAVING_LABEL[b.jenis_saving] ?? b.jenis_saving}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTerpilih(kode || null)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-[#F4F6FC] hover:text-[#1A284F]"
                  >
                    {b.status === 'DIKIRIM' && bolehVerif ? 'Verifikasi' : 'Lihat'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <EmptyState
            icon={ShieldCheck}
            title={
              memuat ? 'Memuat antrean…' : offline ? 'Belum tersambung ke /api' : 'Belum ada laporan untuk diverifikasi'
            }
          />
        </div>
      )}

      {terpilih && (
        <PanelVerifikasi
          key={`${terpilih}-${versi}`}
          ideaCode={terpilih}
          bolehVerif={bolehVerif}
          onSukses={() => setVersi((v) => v + 1)}
        />
      )}
    </div>
  )
}
