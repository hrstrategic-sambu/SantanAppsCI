import { useEffect, useState } from 'react'
import { Bell, Building2, ChevronDown, LogOut } from 'lucide-react'
import { cn } from '@/app/utils/cn'
import { useLang } from '@/app/context/LangContext'
import { cariUnitUsaha } from '@/app/data/unitUsaha'
import type { SesiDemo } from '@/app/auth/session'

const KUNCI_TAHUN = 'santan_tahun_siklus_v1'

function bacaTahun(): number {
  try {
    const v = Number(localStorage.getItem(KUNCI_TAHUN))
    if (Number.isFinite(v) && v >= 2024 && v <= 2100) return v
  } catch {
    /* abaikan */
  }
  return new Date().getFullYear()
}

function inisial(nama: string): string {
  const bagian = nama.trim().split(/\s+/).filter(Boolean)
  if (bagian.length === 0) return '?'
  if (bagian.length === 1) return bagian[0].slice(0, 2).toUpperCase()
  return (bagian[0][0] + bagian[bagian.length - 1][0]).toUpperCase()
}

export default function TopbarActions({ sesi, onLogout }: { sesi: SesiDemo; onLogout: () => void }) {
  const { lang, setLang, t } = useLang()
  const [tahun, setTahun] = useState<number>(() => bacaTahun())
  const unit = cariUnitUsaha(sesi.unit)

  useEffect(() => {
    try {
      localStorage.setItem(KUNCI_TAHUN, String(tahun))
    } catch {
      /* abaikan */
    }
  }, [tahun])

  const opsiTahun = [tahun - 1, tahun, tahun + 1]

  return (
    <div className="flex items-center gap-1.5">
      {/* Chip unit usaha */}
      <div
        className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-[#F4F6FC] px-2.5 py-1.5 md:flex"
        title={sesi.unit || 'Unit usaha belum dipilih'}
      >
        {unit?.logo ? (
          <img src={unit.logo} alt={unit.kode} className="h-6 w-6 object-contain" />
        ) : (
          <Building2 className="h-4 w-4 text-[#1A284F]" />
        )}
        <span className="max-w-[150px] truncate text-xs font-semibold text-[#1A284F]">
          {sesi.unit || '—'}
        </span>
      </div>

      {/* Tahun siklus */}
      <label className="hidden items-center gap-1 text-xs font-semibold text-slate-500 sm:flex">
        <span className="sr-only">{t('umum.tahunSiklus')}</span>
        <select
          value={tahun}
          onChange={(e) => setTahun(Number(e.target.value))}
          className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-[#1A284F] outline-none focus:border-[#1A284F]"
          title={t('umum.tahunSiklus')}
        >
          {opsiTahun.map((th) => (
            <option key={th} value={th}>
              {th}
            </option>
          ))}
        </select>
      </label>

      {/* Notifikasi */}
      <button
        type="button"
        title={t('umum.notifikasi')}
        aria-label={t('umum.notifikasi')}
        className="relative rounded-xl p-2 text-slate-500 transition-colors hover:bg-[#F4F6FC] hover:text-[#1A284F]"
      >
        <Bell className="h-[18px] w-[18px]" />
      </button>

      {/* Bahasa ID/EN */}
      <div className="flex overflow-hidden rounded-xl border border-slate-200" role="group" aria-label={t('umum.bahasa')}>
        {(['id', 'en'] as const).map((kode) => (
          <button
            key={kode}
            type="button"
            onClick={() => setLang(kode)}
            className={cn(
              'px-2 py-1.5 text-[11px] font-bold uppercase transition-colors',
              lang === kode
                ? 'bg-[#1A284F] text-white'
                : 'bg-white text-slate-500 hover:bg-[#F4F6FC] hover:text-[#1A284F]',
            )}
            aria-pressed={lang === kode}
          >
            {kode}
          </button>
        ))}
      </div>

      {/* Menu pengguna */}
      <details className="relative">
        <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl border border-slate-200 px-2 py-1.5 transition-colors hover:bg-[#F4F6FC] [&::-webkit-details-marker]:hidden">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1A284F] text-[11px] font-bold text-white">
            {inisial(sesi.nama)}
          </span>
          <span className="hidden max-w-[120px] truncate text-xs font-semibold text-[#1A284F] md:block">
            {sesi.nama}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        </summary>
        <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
          <div className="rounded-xl bg-[#F4F6FC] px-3 py-2">
            <p className="truncate text-sm font-semibold text-[#1A284F]">{sesi.nama}</p>
            <p className="truncate text-[11px] text-slate-500">ID: {sesi.idKaryawan}</p>
            <p className="truncate text-[11px] text-slate-500">{sesi.unit}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="mt-2 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[#B84A4A] transition-colors hover:bg-[#FBECE5]"
          >
            <LogOut className="h-4 w-4" />
            {t('umum.keluar')}
          </button>
        </div>
      </details>
    </div>
  )
}
