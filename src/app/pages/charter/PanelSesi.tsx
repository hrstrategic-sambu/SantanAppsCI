import { useCallback, useEffect, useMemo, useState } from 'react'
import { Lock, LockOpen, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import {
  ambilSesi,
  ideDariSesi,
  tambahPanelis,
  tandaiHadir,
  ubahStatusSesi,
  type PanelisSesi,
  type SesiDetail,
} from '@/app/api/sesi'
import FormNilaiPanelis from '@/app/pages/charter/FormNilaiPanelis'
import {
  KELAS_INPUT,
  KELAS_STATUS_SESI,
  labelJenisSesi,
  labelStatusSesi,
  samarNik,
  tanggalPendek,
} from '@/app/pages/charter/sesiKonstanta'

/**
 * Panel detail sesi penilaian (FR-AKH-002, BR-407/BR-410): status sesi (buka/tutup), panelis
 * (tambah + kehadiran), kriteria dengan rata skor panelis, layar panelis untuk mengirim skor,
 * dan ringkasan berita acara bila sudah dibuat.
 */
export default function PanelSesi({
  sesiId,
  bolehKelola,
  bolehNilai,
  onBerubah,
}: {
  sesiId: string
  bolehKelola: boolean
  bolehNilai: boolean
  onBerubah: () => void
}) {
  const [data, setData] = useState<SesiDetail | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [galat, setGalat] = useState('')
  const [offline, setOffline] = useState(false)
  const [sibuk, setSibuk] = useState<string | null>(null)
  const [nikBaru, setNikBaru] = useState('')
  const [galatNik, setGalatNik] = useState('')

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await ambilSesi(sesiId)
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
  }, [sesiId])

  useEffect(() => {
    void muat()
  }, [muat])

  const skorPerPanelis = useMemo(() => {
    const peta = new Map<string, number>()
    for (const n of data?.nilai ?? []) {
      peta.set(n.sesi_panelis_id, (peta.get(n.sesi_panelis_id) ?? 0) + Number(n.nilai))
    }
    return peta
  }, [data])

  const ubahStatus = async (ke: 'DIBUKA' | 'DITUTUP') => {
    setSibuk(ke)
    const res = await ubahStatusSesi(sesiId, ke)
    if (res.ok) {
      toast.success(`Sesi ${ke === 'DIBUKA' ? 'dibuka' : 'ditutup'}`)
      await muat()
      onBerubah()
    } else if (res.offline) toast.error('Server /api belum aktif')
    else toast.error(`${res.kode}: ${res.pesan}`)
    setSibuk(null)
  }

  const tambah = async () => {
    const nik = nikBaru.trim()
    if (!nik) {
      setGalatNik('Isi NIK karyawan yang akan menjadi panelis.')
      return
    }
    setSibuk('tambah')
    setGalatNik('')
    const res = await tambahPanelis(sesiId, nik)
    if (res.ok) {
      toast.success(`Panelis ${res.data.nama} ditambahkan`)
      setNikBaru('')
      await muat()
      onBerubah()
    } else if (res.offline) setGalatNik('Server /api belum aktif')
    else setGalatNik(`${res.kode}: ${res.pesan}`)
    setSibuk(null)
  }

  const ubahHadir = async (p: PanelisSesi) => {
    setSibuk(p.id)
    const res = await tandaiHadir(sesiId, p.id, !p.hadir)
    if (res.ok) toast.success(`${p.nama} ditandai ${res.data.hadir ? 'hadir' : 'tidak hadir'}`)
    else if (res.offline) toast.error('Server /api belum aktif')
    else toast.error(`${res.kode}: ${res.pesan}`)
    if (res.ok) await muat()
    setSibuk(null)
  }

  if (memuat && !data) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-500">Memuat sesi…</div>
  }
  if (offline || galat || !data) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
        {offline ? 'Server /api belum aktif — detail sesi belum dapat dimuat.' : galat || 'Sesi tidak ditemukan.'}
      </div>
    )
  }

  const s = data.sesi
  const ide = ideDariSesi(s.ide)
  const kHadir = 'rounded-full bg-[#E6F4EE] px-2.5 py-1 text-[10px] font-semibold text-[#1E5C3A]'
  const kBelum = 'rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500'

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1A284F]">
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${KELAS_STATUS_SESI[s.status] ?? 'bg-slate-100 text-slate-600'}`}>
              {labelStatusSesi(s.status)}
            </span>
            <span className="rounded-full bg-[#EAEFF9] px-2 py-0.5 text-[10px] font-semibold text-[#1E3A6E]">
              {labelJenisSesi(s.jenis)}
            </span>
            <span className="font-mono">{ide?.idea_code ?? '—'}</span>
            <span className="font-normal text-slate-500">
              {tanggalPendek(s.tanggal)}
              {s.jam ? ` · ${String(s.jam).slice(0, 5)}` : ''}
              {s.lokasi ? ` · ${s.lokasi}` : ''}
            </span>
          </p>
          <p className="mt-1 text-sm font-semibold text-[#1A284F]">{ide?.judul ?? 'Ide tidak ditemukan'}</p>
          <p className="mt-0.5 font-mono text-[10px] text-slate-400">token {s.token}</p>
        </div>
        {bolehKelola && (s.status === 'TERJADWAL' || s.status === 'DIBUKA') && (
          <button
            type="button"
            onClick={() => void ubahStatus(s.status === 'TERJADWAL' ? 'DIBUKA' : 'DITUTUP')}
            disabled={sibuk !== null}
            className={
              s.status === 'TERJADWAL'
                ? 'inline-flex items-center gap-1.5 rounded-xl bg-[#1E5C3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#17492E] disabled:opacity-50'
                : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#131d3b] disabled:opacity-50'
            }
          >
            {s.status === 'TERJADWAL' ? <LockOpen className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            {sibuk === 'DIBUKA' || sibuk === 'DITUTUP'
              ? 'Memproses…'
              : s.status === 'TERJADWAL'
                ? 'Buka sesi'
                : 'Tutup sesi'}
          </button>
        )}
      </div>

      <section className="space-y-2">
        <p className="text-xs font-bold text-[#1A284F]">Panelis ({data.panelis.length})</p>
        {data.panelis.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-xs">
              <tbody>
                {data.panelis.map((p) => (
                  <tr key={p.id} className="border-b border-slate-100">
                    <td className="py-1.5 pr-3 text-slate-700">{p.nama}</td>
                    <td className="py-1.5 pr-3 font-mono text-[11px] text-slate-500">{samarNik(p.nik)}</td>
                    <td className="py-1.5 pr-3">
                      {bolehKelola && s.status !== 'DITUTUP' ? (
                        <button
                          type="button"
                          onClick={() => void ubahHadir(p)}
                          disabled={sibuk === p.id}
                          className={p.hadir ? kHadir : `${kBelum} hover:bg-slate-200`}
                        >
                          {p.hadir ? 'Hadir ✓' : 'Tandai hadir'}
                        </button>
                      ) : (
                        <span className={p.hadir ? kHadir : kBelum}>{p.hadir ? 'Hadir' : 'Belum'}</span>
                      )}
                    </td>
                    <td className="py-1.5 pr-3 tabular-nums text-slate-600">
                      {skorPerPanelis.has(p.id) ? skorPerPanelis.get(p.id)?.toFixed(2) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[11px] text-slate-500">Belum ada panelis terdaftar.</p>
        )}
        {bolehKelola && s.status !== 'DITUTUP' && (
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-[11px] text-slate-500">
              Tambah panelis (NIK)
              <input
                value={nikBaru}
                onChange={(e) => setNikBaru(e.target.value)}
                className={`mt-0.5 block w-40 font-mono ${KELAS_INPUT}`}
              />
            </label>
            <button
              type="button"
              onClick={() => void tambah()}
              disabled={sibuk === 'tambah'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 hover:bg-[#F4F6FC] disabled:opacity-50"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {sibuk === 'tambah' ? 'Menambah…' : 'Tambah'}
            </button>
          </div>
        )}
        {galatNik && <p className="text-[11px] text-amber-800">{galatNik}</p>}
      </section>

      <section className="space-y-2">
        <p className="text-xs font-bold text-[#1A284F]">Kriteria &amp; rata skor panelis</p>
        {data.kriteria.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-xs">
              <tbody>
                {data.kriteria.map((k) => {
                  const r = data.rata[k.kode]
                  return (
                    <tr key={k.kode} className="border-b border-slate-100">
                      <td className="py-1.5 pr-3">
                        <p className="font-semibold text-slate-700">{k.nama}</p>
                        <p className="font-mono text-[10px] text-slate-400">
                          {k.kode}
                          {k.tahap ? ` · ${k.tahap}` : ''} · bobot {k.bobot}
                        </p>
                      </td>
                      <td className="w-24 py-1.5 pr-3 text-right tabular-nums font-semibold text-[#1A284F]">
                        {r ? r.rata.toFixed(2) : '—'}
                      </td>
                      <td className="w-28 py-1.5 pr-3 text-right text-[10px] text-slate-500">
                        {r ? `${r.jumlah} panelis` : 'belum dinilai'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-[11px] text-amber-800">
            {data.kriteria_kosong
              ? 'Kriteria penilaian akhir belum diisi (master_kriteria_akhir kosong — isi lewat Referensi → Kriteria Charter & Akhir, FR-SET-004).'
              : 'Kriteria belum tersedia.'}
          </p>
        )}
      </section>

      {s.status === 'DIBUKA' && bolehNilai && data.kriteria.length > 0 && data.panelis.length > 0 && (
        <FormNilaiPanelis
          key={`${sesiId}-${data.nilai.length}`}
          sesiId={sesiId}
          panelis={data.panelis}
          kriteria={data.kriteria}
          onSukses={() => {
            void muat()
            onBerubah()
          }}
        />
      )}
      {s.status !== 'DIBUKA' && (
        <p className="text-[11px] text-slate-500">
          Layar panelis aktif setelah sesi berstatus <strong>DIBUKA</strong> (saat ini {labelStatusSesi(s.status)}).
        </p>
      )}
      {s.status === 'DIBUKA' && !bolehNilai && (
        <p className="text-[11px] text-slate-500">
          Layar panelis hanya untuk peran PANELIS atau KOMITE (izin sesi.nilai).
        </p>
      )}

      <section className="space-y-1">
        <p className="text-xs font-bold text-[#1A284F]">Berita acara</p>
        {data.berita_acara ? (
          <div className="rounded-xl border border-[#BBE0CE] bg-[#E6F4EE]/60 p-3 text-[11px] text-[#1E5C3A]">
            <p className="font-semibold">{data.berita_acara.nomor}</p>
            <p className="mt-0.5 whitespace-pre-line">{data.berita_acara.hasil}</p>
          </div>
        ) : (
          <p className="text-[11px] text-slate-500">
            Belum ada berita acara untuk sesi ini — buat di menu <strong>Berita Acara</strong>.
          </p>
        )}
      </section>
    </div>
  )
}
