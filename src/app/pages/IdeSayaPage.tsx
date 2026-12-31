import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Inbox, Info, Lightbulb, PlusCircle } from 'lucide-react'
import { daftarIdeSaya, type BarisIdeSaya } from '@/app/api/ide'
import EmptyState from '@/app/components/ui/EmptyState'
import IdeSayaTable from '@/app/pages/ideation/IdeSayaTable'

/** "Ide Saya" (PR-302): daftar ide milik pengguna sesi dari `GET /api/ide`. */
export default function IdeSayaPage() {
  const [baris, setBaris] = useState<BarisIdeSaya[] | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [offline, setOffline] = useState(false)
  const [galat, setGalat] = useState('')

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await daftarIdeSaya()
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
  }, [])

  useEffect(() => {
    void muat()
  }, [muat])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
            <Lightbulb className="h-5 w-5" />
            Ide Saya
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Daftar ide yang Anda kirim beserta status tindak lanjutnya. Untuk pencarian publik tanpa login gunakan
            halaman{' '}
            <Link to="/cek-status" className="font-semibold text-[#2F5597] hover:underline">
              Cek Status Ide
            </Link>
            .
          </p>
        </div>
        <Link
          to="/ideation/form"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          Kirim ide baru
        </Link>
      </div>

      {offline && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Server /api belum aktif — daftar ide belum dapat dimuat.</span>
        </div>
      )}

      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {baris && baris.length > 0 ? (
          <IdeSayaTable baris={baris} />
        ) : (
          <EmptyState
            icon={Inbox}
            title={memuat ? 'Memuat daftar ide…' : offline ? 'Belum tersambung ke /api' : 'Belum ada ide'}
            description="Kirim ide pertama Anda lewat Form Ideation (4 langkah)."
          />
        )}
      </div>
    </div>
  )
}
