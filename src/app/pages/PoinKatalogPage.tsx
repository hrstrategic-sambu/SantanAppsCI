import { useCallback, useEffect, useState } from 'react'
import { Gift, Info } from 'lucide-react'
import { toast } from 'sonner'
import { ambilSaldo, daftarHadiah, tukarHadiah, type Hadiah, type HasilTukar, type SaldoPoin } from '@/app/api/poin'
import EmptyState from '@/app/components/ui/EmptyState'
import SaldoCards from '@/app/pages/poin/SaldoCards'
import KartuHadiah from '@/app/pages/poin/KartuHadiah'

/**
 * Katalog Hadiah & Penukaran (PR-704, PR-705): katalog aktif dari `GET /api/poin/hadiah`,
 * pengajuan tukar lewat `POST /api/poin/tukar` (poin ditahan sampai diserahkan/dibatalkan).
 */
export default function PoinKatalogPage() {
  const [saldo, setSaldo] = useState<SaldoPoin | null>(null)
  const [hadiah, setHadiah] = useState<Hadiah[] | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [memproses, setMemproses] = useState(false)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')
  const [terakhir, setTerakhir] = useState<HasilTukar | null>(null)

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const [rSaldo, rHadiah] = await Promise.all([ambilSaldo(), daftarHadiah()])
    if (rSaldo.offline || rHadiah.offline) {
      setOffline(true)
      setHadiah(null)
      setMemuat(false)
      return
    }
    setOffline(false)
    if (rSaldo.ok) setSaldo(rSaldo.data.saldo)
    if (rHadiah.ok) setHadiah(rHadiah.data.baris)
    setMemuat(false)
  }, [])

  useEffect(() => {
    void muat()
  }, [muat])

  const tukar = async (kode: string) => {
    setGalat('')
    setMemproses(true)
    const res = await tukarHadiah(kode)
    if (res.ok) {
      setTerakhir(res.data)
      toast.success(`Penukaran ${res.data.nomor} diajukan — poin ${res.data.poin} ditahan`)
      await muat()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — penukaran belum dapat diajukan.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemproses(false)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <Gift className="h-5 w-5" />
          Katalog Hadiah
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Tukar poin dengan hadiah aktif. Pengajuan membuat status <strong>DIAJUKAN</strong> — poin ditahan; pengambilan
          hadiah diverifikasi Komite (cek kartu identitas) hingga status <strong>DISERAHKAN</strong>.
        </p>
      </div>

      <SaldoCards saldo={saldo} />

      {terakhir && (
        <div className="rounded-2xl border border-[#BBE0CE] bg-[#E6F4EE]/60 px-4 py-3 text-xs text-[#1E5C3A]">
          Penukaran <strong>{terakhir.nomor}</strong> diajukan · {terakhir.hadiah.nama} ({terakhir.poin} poin) · saldo{' '}
          {terakhir.saldo_sebelum} → <strong>{terakhir.saldo_setelah}</strong>. Lihat daftar di menu Penukaran Hadiah.
        </div>
      )}

      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Server /api belum aktif — katalog hadiah belum dapat dimuat.</span>
        </div>
      )}
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      {hadiah && hadiah.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {hadiah.map((h) => (
            <KartuHadiah key={h.id} hadiah={h} saldo={saldo?.saldo ?? 0} memproses={memproses} onTukar={(kode) => void tukar(kode)} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <EmptyState
            icon={Gift}
            title={memuat ? 'Memuat katalog hadiah…' : offline ? 'Belum tersambung ke /api' : 'Belum ada hadiah aktif'}
            description="Komite/Administrator dapat menambah hadiah lewat POST /api/poin/hadiah."
          />
        </div>
      )}
    </div>
  )
}
