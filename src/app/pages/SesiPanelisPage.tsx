import { useCallback, useEffect, useState } from 'react'
import { CalendarClock, Info } from 'lucide-react'
import { bacaSesi } from '@/app/auth/session'
import { daftarSesi, type SesiRingkas } from '@/app/api/sesi'
import EmptyState from '@/app/components/ui/EmptyState'
import DaftarSesiPanel from '@/app/pages/charter/DaftarSesiPanel'
import FormJadwalSesi from '@/app/pages/charter/FormJadwalSesi'
import PanelSesi from '@/app/pages/charter/PanelSesi'
import { JENIS_SESI_UI, KELAS_INPUT, LABEL_STATUS_SESI } from '@/app/pages/charter/sesiKonstanta'

/**
 * Presentasi & Sesi Panelis (PR-503, FR-AKH-002): jadwalkan sesi bertoken (KOMITE/ADMIN),
 * buka/tutup sesi, kelola panelis & kehadiran, lihat rata skor panelis, lalu layar panelis
 * untuk mengirim skor 1–5 (verifikasi nama + 4 digit terakhir NIK, BR-407).
 */
export default function SesiPanelisPage() {
  const sesiPengguna = bacaSesi()
  const bolehKelola = Boolean(sesiPengguna?.peran.some((p) => p === 'KOMITE' || p === 'ADMINISTRATOR'))
  const bolehNilai = Boolean(sesiPengguna?.peran.some((p) => p === 'PANELIS' || p === 'KOMITE'))
  const [daftar, setDaftar] = useState<SesiRingkas[] | null>(null)
  const [jenis, setJenis] = useState('')
  const [status, setStatus] = useState('')
  const [terpilihId, setTerpilihId] = useState<string | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')
  const [versi, setVersi] = useState(0)

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await daftarSesi({ jenis: jenis || undefined, status: status || undefined })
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
  }, [jenis, status, versi])

  useEffect(() => {
    void muat()
  }, [muat])

  const muatUlangDaftar = () => setVersi((v) => v + 1)

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <CalendarClock className="h-5 w-5" />
          Presentasi &amp; Sesi Panelis
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Sesi bertoken (BR-407): TERJADWAL → DIBUKA → DITUTUP. Panelis memverifikasi nama + 4 digit terakhir NIK lalu
          mengirim skor 1–5 tiap kriteria; kirim ulang mengganti skor sebelumnya. Sesi penilaian akhir hanya untuk
          proyek SELESAI (FR-AKH-001).
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-1 text-sm font-bold text-[#1A284F]">1 · Jadwalkan sesi</h2>
        {bolehKelola ? (
          <>
            <p className="mb-3 text-[11px] text-slate-500">
              Token sesi dibuat otomatis server. NIK panelis wajib ada &amp; aktif di master karyawan.
            </p>
            <FormJadwalSesi
              onSukses={(id) => {
                setTerpilihId(id)
                muatUlangDaftar()
              }}
            />
          </>
        ) : (
          <p className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-[11px] text-amber-800">
            Penjadwalan sesi hanya untuk KOMITE / ADMINISTRATOR (izin server sesi.kelola). Panelis tetap dapat mengirim
            skor saat sesi berstatus DIBUKA.
          </p>
        )}
      </section>

      <section className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-bold text-[#1A284F]">2 · Daftar sesi</h2>
          <select
            aria-label="Filter jenis"
            value={jenis}
            onChange={(e) => setJenis(e.target.value)}
            className={`ml-auto ${KELAS_INPUT}`}
          >
            <option value="">Semua jenis</option>
            {JENIS_SESI_UI.map((j) => (
              <option key={j.kode} value={j.kode}>
                {j.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={KELAS_INPUT}
          >
            <option value="">Semua status</option>
            {Object.keys(LABEL_STATUS_SESI).map((k) => (
              <option key={k} value={k}>
                {LABEL_STATUS_SESI[k]}
              </option>
            ))}
          </select>
        </div>

        {offline && (
          <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Server /api belum aktif — daftar sesi belum dapat dimuat.</span>
          </div>
        )}
        {galat && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
        )}

        {daftar && daftar.length > 0 ? (
          <DaftarSesiPanel daftar={daftar} terpilihId={terpilihId} onPilih={(id) => setTerpilihId(id)} />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <EmptyState
              icon={CalendarClock}
              title={memuat ? 'Memuat sesi…' : offline ? 'Belum tersambung ke /api' : 'Belum ada sesi penilaian'}
            />
          </div>
        )}
      </section>

      {terpilihId && (
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-[#1A284F]">3 · Panel sesi</h2>
          <PanelSesi
            key={terpilihId}
            sesiId={terpilihId}
            bolehKelola={bolehKelola}
            bolehNilai={bolehNilai}
            onBerubah={muatUlangDaftar}
          />
        </section>
      )}
    </div>
  )
}
