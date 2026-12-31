import { useCallback, useEffect, useState } from 'react'
import { Inbox, Info, ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import { daftarPenukaran, ubahStatusPenukaran, type BarisPenukaran } from '@/app/api/poin'
import { bacaSesi } from '@/app/auth/session'
import EmptyState from '@/app/components/ui/EmptyState'
import KartuPenukaran from '@/app/pages/poin/KartuPenukaran'
import { STATUS_PENUKARAN, labelStatusPenukaran } from '@/app/pages/poin/konstanta'

const kelasInput =
  'rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#1A284F]'

/**
 * Penukaran Hadiah (PR-705): daftar penukaran (milik sendiri; Komite/Administrator dapat
 * melihat semua) + aksi status: Tandai Siap Diambil → Serahkan (poin dipotong, stok −1) atau
 * Batalkan (catatan wajib, poin kembali) — BR-609.
 */
export default function PoinPenukaranPage() {
  const sesi = bacaSesi()
  const bolehKelola = Boolean(sesi?.peran.some((p) => p === 'KOMITE' || p === 'ADMINISTRATOR'))

  const [semua, setSemua] = useState(false)
  const [status, setStatus] = useState('')
  const [baris, setBaris] = useState<BarisPenukaran[] | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [memprosesId, setMemprosesId] = useState<string | null>(null)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await daftarPenukaran({ status, semua: bolehKelola && semua, ukuran: 100 })
    if (res.ok) {
      setOffline(false)
      setBaris(res.data.baris)
    } else if (res.offline) {
      setOffline(true)
      setBaris(null)
    } else {
      setOffline(false)
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [status, semua, bolehKelola])

  useEffect(() => {
    void muat()
  }, [muat])

  const aksi = async (id: string, ke: string, catatan?: string) => {
    setGalat('')
    setMemprosesId(id)
    const res = await ubahStatusPenukaran({ id, ke, catatan })
    if (res.ok) {
      toast.success(`Penukaran ${res.data.nomor} → ${labelStatusPenukaran(res.data.ke)}`)
      await muat()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — status penukaran belum berubah.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemprosesId(null)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <ShoppingBag className="h-5 w-5" />
          Penukaran Hadiah
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Status: <strong>DIAJUKAN</strong> (poin ditahan) → <strong>SIAP_DIAMBIL</strong> →{' '}
          <strong>DISERAHKAN</strong> (poin dipotong, stok berkurang) atau <strong>DIBATALKAN</strong> (poin kembali
          penuh). Pengambilan diverifikasi dengan kartu identitas (cek 4 digit NIK).
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        {bolehKelola && (
          <div className="flex overflow-hidden rounded-xl border border-slate-200">
            {[
              { kode: false, label: 'Milik saya' },
              { kode: true, label: 'Semua' },
            ].map((o) => (
              <button
                key={String(o.kode)}
                type="button"
                onClick={() => setSemua(o.kode)}
                aria-pressed={semua === o.kode}
                className={
                  semua === o.kode
                    ? 'bg-[#1A284F] px-3 py-2 text-xs font-semibold text-white'
                    : 'bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-[#F4F6FC]'
                }
              >
                {o.label}
              </button>
            ))}
          </div>
        )}
        <select aria-label="Status penukaran" value={status} onChange={(e) => setStatus(e.target.value)} className={kelasInput}>
          <option value="">Semua status</option>
          {STATUS_PENUKARAN.map((s) => (
            <option key={s.kode} value={s.kode}>
              {s.label}
            </option>
          ))}
        </select>
        {baris && (
          <span className="ml-auto text-xs text-slate-500">
            <strong className="tabular-nums text-[#1A284F]">{baris.length}</strong> penukaran
          </span>
        )}
      </div>

      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Server /api belum aktif — daftar penukaran belum dapat dimuat.</span>
        </div>
      )}
      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      {baris && baris.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {baris.map((b) => (
            <KartuPenukaran
              key={b.id}
              baris={b}
              bolehKelola={bolehKelola}
              memproses={memprosesId === b.id}
              onAksi={(id, ke, catatan) => void aksi(id, ke, catatan)}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <EmptyState
            icon={Inbox}
            title={memuat ? 'Memuat penukaran…' : offline ? 'Belum tersambung ke /api' : 'Belum ada penukaran'}
            description="Ajukan penukaran dari halaman Katalog Hadiah."
          />
        </div>
      )}
    </div>
  )
}
