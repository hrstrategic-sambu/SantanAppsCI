import { useCallback, useEffect, useState } from 'react'
import { Info, Save, Settings2, Target } from 'lucide-react'
import { toast } from 'sonner'
import { bacaSesi } from '@/app/auth/session'
import { ambilStandar, ubahKuotaIde, ubahStandar, type BarisStandar } from '@/app/api/poin'
import EmptyState from '@/app/components/ui/EmptyState'
import KartuStandar from '@/app/pages/poin/KartuStandar'

/**
 * Standar Poin (FR-POIN-001/FR-POIN-006, PR-701): parameter `standar_poin` — poin tim per band
 * SS/QCC/QCP (BR-603), poin orang per tahap & bobot peran (BR-604/605), ambang band (BR-408) —
 * plus kuota ide berpoin per orang per tahun (BR-606). Perubahan tidak retroaktif (BR-608).
 */
export default function PoinStandarPage() {
  const sesi = bacaSesi()
  const boleh = Boolean(sesi?.peran.some((p) => p === 'KOMITE' || p === 'ADMINISTRATOR'))
  const [baris, setBaris] = useState<BarisStandar[] | null>(null)
  const [kuota, setKuota] = useState('')
  const [memuat, setMemuat] = useState(true)
  const [sibukKunci, setSibukKunci] = useState<string | null>(null)
  const [sibukKuota, setSibukKuota] = useState(false)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await ambilStandar()
    if (res.ok) {
      setOffline(false)
      setBaris(res.data.baris)
      const k = res.data.kuota_ide_per_orang_per_tahun
      setKuota(k === null || k === undefined ? '' : String(k))
    } else if (res.offline) {
      setOffline(true)
      setBaris(null)
    } else {
      setOffline(false)
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [])

  useEffect(() => {
    void muat()
  }, [muat])

  const simpan = async (kunci: string, nilai: unknown): Promise<boolean> => {
    setSibukKunci(kunci)
    setGalat('')
    const res = await ubahStandar(kunci, nilai)
    if (res.ok) {
      toast.success(`${kunci} disimpan — berlaku untuk perhitungan berikutnya (BR-608)`)
      await muat()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — perubahan belum tersimpan.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setSibukKunci(null)
    return res.ok
  }

  const simpanKuota = async () => {
    const angka = Number(kuota)
    if (!Number.isInteger(angka) || angka < 0) {
      toast.error('Kuota harus bilangan bulat ≥ 0 (0 = tanpa batas)')
      return
    }
    setSibukKuota(true)
    setGalat('')
    const res = await ubahKuotaIde(angka)
    if (res.ok) {
      toast.success(`Kuota ide berpoin = ${angka} per orang per tahun`)
      await muat()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — kuota belum tersimpan.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setSibukKuota(false)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <Settings2 className="h-5 w-5" />
          Standar Poin
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Parameter poin terkelola: poin tim per band (BR-603), bobot peran (BR-604), poin orang per tahap (BR-605),
          ambang band skor (BR-408), dan kuota ide berpoin per orang per tahun (BR-606). Perubahan hanya berlaku ke
          depan — baris Buku Poin yang sudah tercatat tidak berubah (BR-608).
        </p>
      </div>

      {!boleh && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          Layar ini untuk peran <strong>KOMITE</strong> / <strong>ADMINISTRATOR</strong> (izin server{' '}
          <code>poin.standar</code>). Anda tetap dapat melihat Buku Poin &amp; Saldo.
        </div>
      )}
      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Server /api belum aktif — parameter standar poin belum dapat dimuat.</span>
        </div>
      )}
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#1A284F]">
              <Target className="h-3.5 w-3.5" />
              Kuota ide berpoin per orang per tahun
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-slate-400">poin.kuota_ide_per_orang_per_tahun</p>
          </div>
          <div className="flex items-end gap-2">
            <label className="text-[10px] font-medium text-slate-500">
              Kuota
              <input
                type="number"
                min={0}
                step={1}
                value={kuota}
                onChange={(e) => setKuota(e.target.value)}
                className="mt-0.5 block w-24 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs tabular-nums text-slate-700 outline-none focus:border-[#1A284F]"
              />
            </label>
            <button
              type="button"
              onClick={() => void simpanKuota()}
              disabled={sibukKuota || memuat}
              className={
                sibukKuota || memuat
                  ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-500'
                  : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#131d3b]'
              }
            >
              <Save className="h-3.5 w-3.5" />
              {sibukKuota ? 'Menyimpan…' : 'Simpan kuota'}
            </button>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          Dipakai usulan poin tertinggal tahap IDE (BR-606). Nilai 0 = tanpa batas; kelebihan ide berpoin tercatat di
          catatan usulan.
        </p>
      </section>

      {baris && baris.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {baris.map((b) => (
            <KartuStandar
              key={`${b.kunci}-${JSON.stringify(b.nilai)}-${b.diperbarui_pada}`}
              baris={b}
              onSimpan={simpan}
              sibuk={sibukKunci === b.kunci}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <EmptyState
            icon={Settings2}
            title={memuat ? 'Memuat parameter…' : offline ? 'Belum tersambung ke /api' : 'Belum ada parameter standar poin'}
            description="Tabel standar_poin berisi 9 kunci default BR-603/604/605 bila migrasi G4 sudah berjalan."
          />
        </div>
      )}
    </div>
  )
}
