import { Link } from 'react-router'
import { CheckCircle2, ExternalLink, PlusCircle } from 'lucide-react'
import type { HasilBuatIde } from '@/app/api/ide'

/** Panel sukses setelah ide terkirim — menampilkan IDEA CODE (FR-IDE-002). */
export default function IdeasiSukses({ hasil, onMulaiLagi }: { hasil: HasilBuatIde; onMulaiLagi: () => void }) {
  return (
    <div className="pa-card-motion mx-auto max-w-2xl rounded-2xl border border-[#BBE0CE] bg-[#E6F4EE]/60 p-6 text-center shadow-sm">
      <CheckCircle2 className="mx-auto h-10 w-10 text-[#2E8555]" />
      <h2 className="mt-3 text-lg font-semibold text-[#1A284F]">Ide berhasil dikirim</h2>
      <p className="mt-1 text-xs text-slate-600">
        Simpan IDEA CODE berikut untuk memantau status tindak lanjut ide Anda.
      </p>
      <p className="mt-3 inline-block rounded-xl border border-slate-200 bg-white px-4 py-2 font-mono text-lg font-bold text-[#1A284F]">
        {hasil.idea_code}
      </p>
      <p className="mt-2 text-[11px] text-slate-500">
        Tahun siklus {hasil.tahun_siklus} · kode departemen {hasil.kode_dept}
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Link
          to="/ideation/status"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Lihat daftar ide saya
        </Link>
        <Link
          to="/cek-status"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#1A284F] transition-colors hover:bg-[#F4F6FC]"
        >
          Cek status publik
        </Link>
        <button
          type="button"
          onClick={onMulaiLagi}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-[#F4F6FC]"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          Kirim ide lain
        </button>
      </div>
    </div>
  )
}
