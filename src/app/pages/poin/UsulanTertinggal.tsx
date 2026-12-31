import { useCallback, useState } from 'react'
import { Calculator } from 'lucide-react'
import { toast } from 'sonner'
import { hitungTertinggal, terapkanPoin, type HasilUsulan } from '@/app/api/poin'
import TabelUsulan from '@/app/pages/poin/TabelUsulan'

const TAHUN_INI = new Date().getFullYear()

/** Hitung poin tertinggal (FR-POIN-008, BR-611): usulan dihitung ulang server saat diterapkan. */
export default function UsulanTertinggal() {
  const [tahun, setTahun] = useState(TAHUN_INI)
  const [hasil, setHasil] = useState<HasilUsulan | null>(null)
  const [pilih, setPilih] = useState<Set<string>>(new Set())
  const [memuat, setMemuat] = useState(false)
  const [memproses, setMemproses] = useState(false)
  const [galat, setGalat] = useState('')

  const hitung = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await hitungTertinggal(tahun)
    if (res.ok) {
      setHasil(res.data)
      setPilih(new Set(res.data.usulan.map((u) => u.kunci)))
    } else if (res.offline) {
      setGalat('Server /api belum aktif — perhitungan poin tertinggal belum tersedia.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [tahun])

  const toggle = (kunci: string) => {
    setPilih((s) => {
      const n = new Set(s)
      if (n.has(kunci)) n.delete(kunci)
      else n.add(kunci)
      return n
    })
  }

  const terapkan = async () => {
    if (pilih.size === 0) {
      setGalat('Pilih minimal satu usulan untuk diterapkan.')
      return
    }
    setMemproses(true)
    setGalat('')
    const res = await terapkanPoin(tahun, [...pilih])
    if (res.ok) {
      toast.success(`${res.data.diterapkan} usulan diterapkan · total ${res.data.total_poin} poin`)
      await hitung()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — usulan belum diterapkan.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemproses(false)
  }

  const poinTerpilih = hasil
    ? hasil.usulan.filter((u) => pilih.has(u.kunci)).reduce((acc, u) => acc + u.poin, 0)
    : 0

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Tahun siklus"
          value={tahun}
          onChange={(e) => setTahun(Number(e.target.value))}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-[#1A284F]"
        >
          {[TAHUN_INI - 1, TAHUN_INI, TAHUN_INI + 1].map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void hitung()}
          disabled={memuat}
          className={
            memuat
              ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white opacity-60'
              : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
          }
        >
          <Calculator className="h-3.5 w-3.5" />
          {memuat ? 'Menghitung…' : 'Hitung usulan'}
        </button>
      </div>

      {galat && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">{galat}</div>
      )}

      {hasil && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {Object.entries(hasil.per_tahap).map(([tahap, v]) => (
              <span key={tahap} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-slate-600">
                {tahap}: <strong className="text-[#1A284F]">{v.jumlah}</strong> usulan ·{' '}
                <strong className="text-[#1A284F]">{v.poin}</strong> poin
              </span>
            ))}
            <span className="rounded-full border border-slate-200 bg-[#F4F6FC] px-2.5 py-1 text-slate-600">
              Kuota ide berpoin: <strong className="text-[#1A284F]">{hasil.kuota_ide || 'tanpa batas'}</strong>
            </span>
          </div>

          {hasil.catatan.length > 0 && (
            <ul className="list-disc rounded-xl border border-slate-200 bg-[#F4F6FC] px-5 py-2 text-[11px] text-slate-600">
              {hasil.catatan.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          )}

          {hasil.usulan.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-white px-3 py-4 text-center text-[11px] text-slate-500">
              Tidak ada usulan poin tertinggal untuk tahun {hasil.tahun}.
            </p>
          ) : (
            <>
              <TabelUsulan usulan={hasil.usulan} pilih={pilih} onToggle={toggle} />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-slate-500">
                  Terpilih <strong className="tabular-nums text-[#1A284F]">{pilih.size}</strong> dari{' '}
                  {hasil.usulan.length} usulan · total{' '}
                  <strong className="tabular-nums text-[#1A284F]">{poinTerpilih}</strong> poin
                </p>
                <button
                  type="button"
                  onClick={() => void terapkan()}
                  disabled={memproses || pilih.size === 0}
                  className={
                    memproses || pilih.size === 0
                      ? 'cursor-not-allowed rounded-xl bg-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-500'
                      : 'rounded-xl bg-[#1E5C3A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#17492E]'
                  }
                >
                  {memproses ? 'Menerapkan…' : `Terapkan ${pilih.size} usulan`}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
