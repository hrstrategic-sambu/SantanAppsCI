import { useCallback, useEffect, useState } from 'react'
import { BookOpen, Info } from 'lucide-react'
import { bacaSesi } from '@/app/auth/session'
import { ambilKriteria, LABEL_KELOMPOK, type DataKriteria } from '@/app/api/kriteria'
import EditorKelompok from '@/app/pages/kriteria/EditorKelompok'

/**
 * Kriteria Charter & Akhir (PR-105, FR-SET-004 / FR-AKH-001): 5 pilar charter (BR-403) +
 * item penilaian akhir SS 9 item / QCC-QCP 11 item DMAIC (BR-403/BR-406). Item akhir dimuat
 * dari sheet E-SANTAN atau diisi Komite; Σ bobot per kelompok wajib 1,00.
 */
export default function KriteriaPage() {
  const sesiPengguna = bacaSesi()
  const bolehKelola = Boolean(sesiPengguna?.peran.some((p) => p === 'KOMITE' || p === 'ADMINISTRATOR'))
  const [data, setData] = useState<DataKriteria | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')
  const [versi, setVersi] = useState(0)

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await ambilKriteria()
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
  }, [versi])

  useEffect(() => {
    void muat()
  }, [muat])

  const totalCharter = data
    ? Math.round(data.charter.reduce((a, k) => a + Number(k.bobot), 0) * 10000) / 10000
    : 0

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <BookOpen className="h-5 w-5" />
          Kriteria Charter &amp; Akhir
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Charter: 5 pilar dengan bobot tetap 20/20/15/20/25 (BR-403). Penilaian akhir: SS 9 item (4 grup) dan
          QCC/QCP 11 item DMAIC (BR-406) — kosong sampai dimuat dari sheet E-SANTAN atau diisi Komite. Setiap
          kelompok wajib Σ bobot = 1,00; penggantian item bersifat atomik dan tercatat di audit trail.
        </p>
      </div>

      {!bolehKelola && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          Pengisian kriteria hanya untuk peran <strong>KOMITE</strong> / <strong>ADMINISTRATOR</strong> (izin server
          kriteria.kelola). Anda tetap dapat melihat daftar kriteria.
        </div>
      )}
      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Server /api belum aktif — kriteria belum dapat dimuat.</span>
        </div>
      )}
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      {!data ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-500">
          {memuat ? 'Memuat kriteria…' : 'Kriteria tidak tersedia.'}
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#1A284F]">Kriteria charter — 5 pilar</h2>
              <span className="text-[11px] text-slate-500">
                Σ bobot <strong className={Math.abs(totalCharter - 1) <= 0.0001 ? 'text-[#1E5C3A]' : 'text-[#8A5A17]'}>{totalCharter}</strong>
              </span>
            </div>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[480px] border-collapse text-left text-xs">
                <thead className="text-[10px] uppercase text-slate-400">
                  <tr>
                    <th className="py-1 pr-3">#</th>
                    <th className="py-1 pr-3">Kode</th>
                    <th className="py-1 pr-3">Nama pilar</th>
                    <th className="py-1 pr-3 text-right">Bobot</th>
                  </tr>
                </thead>
                <tbody>
                  {data.charter.map((k) => (
                    <tr key={k.kode} className="border-t border-slate-100">
                      <td className="py-1.5 pr-3 tabular-nums text-slate-400">{k.urutan}</td>
                      <td className="py-1.5 pr-3 font-mono text-[11px] text-slate-600">{k.kode}</td>
                      <td className="py-1.5 pr-3 text-slate-700">{k.nama}</td>
                      <td className="py-1.5 pr-3 text-right tabular-nums font-semibold text-[#1A284F]">{Number(k.bobot)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Bobot pilar charter ditetapkan BR-403 (tidak diubah dari layar ini).
            </p>
          </section>

          {(['SS', 'QCC_QCP'] as const).map((kelompok) => (
            <section key={kelompok} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-2 text-sm font-bold text-[#1A284F]">
                Kriteria penilaian akhir — {LABEL_KELOMPOK[kelompok]}
              </h2>
              <EditorKelompok
                key={`${kelompok}-${data.jumlah[kelompok]}-${versi}`}
                kelompok={kelompok}
                target={data.target_jumlah[kelompok]}
                items={data.akhir[kelompok]}
                bolehKelola={bolehKelola}
                onSukses={() => setVersi((v) => v + 1)}
              />
            </section>
          ))}
        </>
      )}
    </div>
  )
}
