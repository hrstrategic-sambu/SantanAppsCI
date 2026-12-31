import { useCallback, useState, type FormEvent } from 'react'
import { FileSignature, Search } from 'lucide-react'
import { ambilCharter, type HasilCharter } from '@/app/api/charter'
import FormCharter from '@/app/pages/charter/FormCharter'
import FormPresentasi from '@/app/pages/charter/FormPresentasi'
import DaftarPresentasi from '@/app/pages/charter/DaftarPresentasi'

/**
 * Project Charter & Presentasi (PR-501, PR-502): buka berdasarkan IDEA CODE →
 * form charter (5 kolom wajib, versi naik saat revisi) + presentasi 5 pilar & keputusan panelis
 * (membuka gerbang DIJALANKAN untuk QCC/QCP, BR-405).
 */
export default function CharterPage() {
  const [kode, setKode] = useState('')
  const [data, setData] = useState<HasilCharter | null>(null)
  const [memuat, setMemuat] = useState(false)
  const [galat, setGalat] = useState('')
  const [segarkan, setSegarkan] = useState(0)

  const muat = useCallback(async (kodeCari: string) => {
    const k = kodeCari.trim().toUpperCase()
    if (!k) {
      setGalat('Masukkan IDEA CODE, mis. ID-2026-DRP-07.')
      return
    }
    setMemuat(true)
    setGalat('')
    const res = await ambilCharter(k)
    if (res.ok) {
      setData(res.data)
      setSegarkan((v) => v + 1)
    } else if (res.offline) {
      setGalat('Server /api belum aktif — charter belum dapat dimuat.')
    } else {
      setData(null)
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [])

  const cari = (e: FormEvent) => {
    e.preventDefault()
    void muat(kode)
  }

  const segarkanUlang = () => {
    if (data) void muat(data.idea_code)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <FileSignature className="h-5 w-5" />
          Project Charter &amp; Presentasi
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Charter wajib untuk QCC/QCP (BR-401); kolom wajib: Business Case, Peluang/Masalah, Goal Statement, Project
          Scope, Target Selesai. Presentasi dinilai 5 pilar (20/20/15/20/25) lalu diputuskan panelis — keputusan{' '}
          <strong>DISETUJUI</strong> membuka transisi DIJALANKAN.
        </p>
      </div>

      <form onSubmit={cari} className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={kode}
            onChange={(e) => setKode(e.target.value)}
            placeholder="IDEA CODE — mis. ID-2026-DRP-07"
            className="w-full rounded-xl border border-slate-200 bg-[#f3f3f5] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1A284F] focus:bg-white"
          />
        </div>
        <button
          type="submit"
          disabled={memuat}
          className={
            memuat
              ? 'cursor-not-allowed rounded-xl bg-[#1A284F] px-4 py-2 text-xs font-semibold text-white opacity-60'
              : 'rounded-xl bg-[#1A284F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
          }
        >
          {memuat ? 'Memuat…' : 'Buka'}
        </button>
      </form>

      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      {data && (
        <>
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-[#F4F6FC]/70 px-4 py-3 text-xs">
            <span className="font-mono font-bold text-[#1A284F]">{data.idea_code}</span>
            <span className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-600">
              Kategori {data.kategori_project ?? '—'}
            </span>
            <span
              className={
                data.charter_wajib
                  ? 'rounded-full bg-[#EAEFF9] px-2.5 py-1 font-semibold text-[#1E3A6E]'
                  : 'rounded-full bg-white px-2.5 py-1 font-semibold text-slate-500'
              }
            >
              {data.charter_wajib ? 'Charter wajib (QCC/QCP)' : 'Charter opsional (SS)'}
            </span>
            <span className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-600">
              {data.charter ? `Charter versi ${data.charter.versi}` : 'Belum ada charter'}
            </span>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-bold text-[#1A284F]">Project Charter (FR-CHT-001)</h2>
            <FormCharter
              key={`${data.idea_code}-${data.charter?.versi ?? 0}-${segarkan}`}
              ideaCode={data.idea_code}
              charter={data.charter}
              onTersimpan={segarkanUlang}
            />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="mb-1 text-sm font-bold text-[#1A284F]">Presentasi &amp; keputusan panelis (FR-CHT-002/003)</h2>
            <p className="mb-3 text-[11px] text-slate-500">
              Presentasi berulang dicatat per ke-n; keputusan terakhir yang berlaku (BR-405).
            </p>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <FormPresentasi
                key={`${data.idea_code}-${data.presentasi.length}-${segarkan}`}
                ideaCode={data.idea_code}
                kriteria={data.kriteria}
                onSelesai={segarkanUlang}
              />
              <div>
                <h3 className="mb-2 text-xs font-bold text-[#1A284F]">Riwayat presentasi</h3>
                <DaftarPresentasi presentasi={data.presentasi} />
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
