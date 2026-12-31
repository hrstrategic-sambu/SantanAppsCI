import { useCallback, useEffect, useState } from 'react'
import { FileCheck2, Info } from 'lucide-react'
import { toast } from 'sonner'
import { bacaSesi } from '@/app/auth/session'
import {
  ambilBeritaAcara,
  buatBeritaAcara,
  daftarSesi,
  ideDariSesi,
  type BeritaAcaraDetail,
  type SesiRingkas,
} from '@/app/api/sesi'
import { KELAS_INPUT, labelJenisSesi, labelStatusSesi, tanggalPendek } from '@/app/pages/charter/sesiKonstanta'

/**
 * Berita Acara per sesi (PR-506, FR-AKH-004, BR-410): satu berita acara per sesi; `hasil` boleh
 * disusun otomatis server dari panelis + hasil resmi. Nomor `BA/<tahun>/<8 id sesi>`. Izin buat
 * `berita_acara.kelola` (KOMITE/ADMINISTRATOR).
 */
export default function BeritaAcaraPage() {
  const sesiPengguna = bacaSesi()
  const bolehKelola = Boolean(sesiPengguna?.peran.some((p) => p === 'KOMITE' || p === 'ADMINISTRATOR'))
  const [daftar, setDaftar] = useState<SesiRingkas[]>([])
  const [sesiId, setSesiId] = useState('')
  const [detail, setDetail] = useState<BeritaAcaraDetail | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')
  const [hasil, setHasil] = useState('')
  const [sibuk, setSibuk] = useState(false)

  const muatDaftar = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await daftarSesi({})
    if (res.ok) {
      setOffline(false)
      setDaftar(res.data.baris)
      setSesiId((cur) => cur || (res.data.baris[0]?.id ?? ''))
    } else if (res.offline) {
      setOffline(true)
      setDaftar([])
    } else {
      setOffline(false)
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [])

  useEffect(() => {
    void muatDaftar()
  }, [muatDaftar])
  const muatDetail = useCallback(async () => {
    if (!sesiId) {
      setDetail(null)
      return
    }
    setGalat('')
    const res = await ambilBeritaAcara(sesiId)
    if (res.ok) {
      setOffline(false)
      setDetail(res.data)
    } else if (res.offline) {
      setOffline(true)
      setDetail(null)
    } else {
      setOffline(false)
      setGalat(`${res.kode}: ${res.pesan}`)
      setDetail(null)
    }
  }, [sesiId])

  useEffect(() => {
    void muatDetail()
  }, [muatDetail])

  const buat = async () => {
    if (!sesiId) return
    setSibuk(true)
    setGalat('')
    const res = await buatBeritaAcara(sesiId, hasil.trim() || undefined)
    if (res.ok) {
      toast.success(`Berita acara ${res.data.nomor} dibuat`)
      setHasil('')
      await muatDetail()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — berita acara belum dibuat.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setSibuk(false)
  }

  const ide = detail ? ideDariSesi(detail.sesi.ide) : null

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <FileCheck2 className="h-5 w-5" />
          Berita Acara
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Satu berita acara per sesi (BR-410): tim, kriteria, skor tiap panelis, kehadiran, dan hasil resmi. Nomor
          BA/&lt;tahun&gt;/&lt;8 id sesi&gt; dibuat server; berkas PDF di bucket santan-lampiran belum dibuat
          (metadata saja).
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <label className="min-w-[280px] flex-1 text-[11px] text-slate-500">
          Sesi penilaian
          <select
            aria-label="Sesi penilaian"
            value={sesiId}
            onChange={(e) => setSesiId(e.target.value)}
            className={`mt-0.5 block w-full ${KELAS_INPUT}`}
          >
            <option value="">— pilih sesi —</option>
            {daftar.map((s) => {
              const i = ideDariSesi(s.ide)
              return (
                <option key={s.id} value={s.id}>
                  {tanggalPendek(s.tanggal)} · {labelJenisSesi(s.jenis)} · {i?.idea_code ?? '—'} ·{' '}
                  {labelStatusSesi(s.status)}
                </option>
              )
            })}
          </select>
        </label>
        <button
          type="button"
          onClick={() => void muatDetail()}
          disabled={memuat || !sesiId}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 hover:bg-[#F4F6FC] disabled:opacity-50"
        >
          Muat ulang
        </button>
      </div>

      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Server /api belum aktif — berita acara belum dapat dimuat.</span>
        </div>
      )}
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      {detail && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div>
            <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1A284F]">
              <span className="font-mono">{ide?.idea_code ?? '—'}</span>
              <span>{labelJenisSesi(detail.sesi.jenis)}</span>
              <span className="font-normal text-slate-500">{tanggalPendek(detail.sesi.tanggal)}</span>
            </p>
            <p className="mt-0.5 text-sm font-semibold text-[#1A284F]">{ide?.judul ?? 'Ide tidak ditemukan'}</p>
            <p className="mt-1 text-[11px] text-slate-500">
              Panelis {detail.panelis.length} (hadir {detail.panelis.filter((p) => p.hadir).length}) · sesi{' '}
              {labelStatusSesi(detail.sesi.status)}
            </p>
          </div>

          {detail.berita_acara ? (
            <div className="rounded-xl border border-[#BBE0CE] bg-[#E6F4EE]/60 p-3 text-xs text-[#1E5C3A]">
              <p className="font-semibold">{detail.berita_acara.nomor}</p>
              <p className="mt-1 whitespace-pre-line">{detail.berita_acara.hasil}</p>
              {detail.berita_acara.dibuat_pada && (
                <p className="mt-1 text-[10px] opacity-80">dibuat {tanggalPendek(detail.berita_acara.dibuat_pada)}</p>
              )}
            </div>
          ) : bolehKelola ? (
            <div className="space-y-2">
              <label className="block text-[11px] text-slate-500">
                Hasil resmi (opsional — kosongkan agar server menyusun otomatis dari panelis &amp; hasil resmi)
                <textarea
                  value={hasil}
                  onChange={(e) => setHasil(e.target.value)}
                  rows={3}
                  placeholder="Contoh: Presentasi ke-1 disetujui dengan revisi minor pada rencana kerja."
                  className={`mt-0.5 block w-full ${KELAS_INPUT}`}
                />
              </label>
              <button
                type="button"
                onClick={() => void buat()}
                disabled={sibuk}
                className={
                  sibuk
                    ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-500'
                    : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
                }
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                {sibuk ? 'Menyimpan…' : 'Buat berita acara'}
              </button>
            </div>
          ) : (
            <p className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-[11px] text-amber-800">
              Belum ada berita acara. Pembuatan hanya untuk peran KOMITE / ADMINISTRATOR (izin server
              berita_acara.kelola).
            </p>
          )}
        </section>
      )}
    </div>
  )
}
