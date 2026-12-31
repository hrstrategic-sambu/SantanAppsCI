import { ShieldCheck } from 'lucide-react'
import { bacaSesi } from '@/app/auth/session'
import UsulanTertinggal from '@/app/pages/poin/UsulanTertinggal'
import FormKoreksi from '@/app/pages/poin/FormKoreksi'

/**
 * Koreksi Poin (FR-POIN-008, BR-601/BR-611) — khusus KOMITE:
 * 1) Hitung poin tertinggal → pilih usulan → terapkan sebagai baris MASUK.
 * 2) Koreksi manual → baris KOREKSI dengan alasan wajib.
 */
export default function PoinKoreksiPage() {
  const sesi = bacaSesi()
  const boleh = Boolean(sesi?.peran.includes('KOMITE'))

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1A284F]">
          <ShieldCheck className="h-5 w-5" />
          Koreksi Poin
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Buku Poin append-only (BR-601): kesalahan tidak diedit, selalu lewat baris baru. Hitung poin tertinggal
          membandingkan hak poin ide/proyek dengan isi buku (BR-611) dan hanya menulis setelah diterapkan.
        </p>
      </div>

      {!boleh && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
          Layar ini hanya untuk peran <strong>KOMITE</strong> (izin server <code>poin.koreksi</code>). Anda tetap dapat
          melihat bukunya di <strong>Buku Poin &amp; Saldo</strong>.
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-1 text-sm font-bold text-[#1A284F]">1 · Hitung poin tertinggal</h2>
        <p className="mb-3 text-[11px] text-slate-500">
          Hak poin: IDE (berpoin / tidak direkomendasikan / gugur, kuota BR-606), CHARTER (keputusan DISETUJUI, beku
          BR-607), GAGAL (proyek gagal). Tahap HASIL menunggu nilai akhir (FR-AKH-003).
        </p>
        <UsulanTertinggal />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-1 text-sm font-bold text-[#1A284F]">2 · Koreksi manual</h2>
        <p className="mb-3 text-[11px] text-slate-500">
          Menambah baris KOREKSI (poin boleh negatif). Alasan wajib dan tercatat pada audit trail.
        </p>
        <FormKoreksi />
      </section>
    </div>
  )
}
