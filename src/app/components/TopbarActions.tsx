import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Bell, ChevronDown, KeyRound, LogOut, User } from 'lucide-react'
import { cn } from '@/app/utils/cn'
import { useLang } from '@/app/context/LangContext'
import type { ProfilKaryawan } from '@/app/auth/api'
import type { SesiDemo } from '@/app/auth/session'
import ModalGantiPassword from '@/app/components/ModalGantiPassword'
import { ambilNotifikasi } from '@/app/api/dashboard'

/** Data dummy badge saat /api tidak tersedia (preview statis). */
const NOTIF_DEMO = 2

function inisial(nama: string): string {
  const bagian = nama.trim().split(/\s+/).filter(Boolean)
  if (bagian.length === 0) return '?'
  if (bagian.length === 1) return bagian[0].slice(0, 2).toUpperCase()
  return (bagian[0][0] + bagian[bagian.length - 1][0]).toUpperCase()
}

export default function TopbarActions({ sesi, profil, onLogout }: { sesi: SesiDemo; profil: ProfilKaryawan | null; onLogout: () => void }) {
  const { lang, setLang, t } = useLang()
  const navigate = useNavigate()
  const [profilTerbuka, setProfilTerbuka] = useState(false)
  const [modalGantiPw, setModalGantiPw] = useState(false)
  const profilRef = useRef<HTMLDivElement>(null)
  const [jumlahNotif, setJumlahNotif] = useState(0)

  useEffect(() => {
    let batal = false
    void ambilNotifikasi().then((hasil) => {
      if (batal) return
      if (hasil.ok) setJumlahNotif(hasil.data.belum_dibaca)
      else if (hasil.offline) setJumlahNotif(NOTIF_DEMO)
    })
    return () => {
      batal = true
    }
  }, [])

  useEffect(() => {
    if (!profilTerbuka) return
    const onOutside = (e: MouseEvent) => {
      if (profilRef.current && !profilRef.current.contains(e.target as Node)) {
        setProfilTerbuka(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfilTerbuka(false)
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onKey)
    }
  }, [profilTerbuka])

  const nama = profil?.nama ?? sesi.nama
  const subjudul = profil?.jabatan || '—'

  return (
    <div className="flex items-center gap-1 sm:gap-3">
      {/* Notifikasi */}
      <button
        type="button"
        title={t('umum.notifikasi')}
        aria-label={t('umum.notifikasi')}
        className="relative rounded-xl p-2 text-white transition-colors hover:bg-white/10"
      >
        <Bell className="h-5 w-5" />
        {jumlahNotif > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white">
            {jumlahNotif > 9 ? '9+' : jumlahNotif}
          </span>
        )}
      </button>

      {/* Pemisah vertikal */}
      <span className="hidden h-7 w-px bg-white/25 sm:block" aria-hidden="true" />

      {/* Menu pengguna */}
      <div ref={profilRef} className="relative">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={profilTerbuka}
          onClick={() => setProfilTerbuka((v) => !v)}
          className="flex items-center gap-2.5 rounded-xl px-1.5 py-1 transition-colors hover:bg-white/10"
        >
          <div className="hidden text-right leading-tight md:block">
            <p className="max-w-[140px] truncate text-sm font-semibold text-white">
              {nama}
            </p>
            <p className="max-w-[140px] truncate text-[10px] tracking-wider text-cyan-100">{subjudul}</p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/60 bg-cyan-100 text-xs font-bold text-[#1A284F]">
            {profil?.foto_profil ? <img src={profil.foto_profil} alt="" className="size-full rounded-full object-cover" /> : inisial(nama)}
          </span>
          <ChevronDown
            className={cn(
              'h-4 w-4 text-white/80 transition-transform',
              profilTerbuka && 'rotate-180',
            )}
          />
        </button>

        {profilTerbuka && (
          <div
            role="menu"
            className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="border-b border-slate-100 px-4 py-3">
              <p className="truncate text-sm font-bold text-slate-800">{nama}</p>
              <p className="truncate text-xs text-slate-500">{subjudul}</p>
            </div>

            <div className="p-1.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfilTerbuka(false)
                  navigate('/profil')
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-[#F4F6FC]"
              >
                <User className="h-4 w-4 text-slate-400" />
                View Profile
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfilTerbuka(false)
                  setModalGantiPw(true)
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-[#F4F6FC]"
              >
                <KeyRound className="h-4 w-4 text-[#6366F1]" />
                Change Password
              </button>
            </div>

            <div className="border-t border-slate-100 p-1.5">
              <button
                type="button"
                role="menuitem"
                onClick={onLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#B84A4A] transition-colors hover:bg-[#FBECE5]"
              >
                <LogOut className="h-4 w-4" />
                {t('umum.keluar')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Toggle bahasa EN/ID */}
      <button
        type="button"
        onClick={() => setLang(lang === 'en' ? 'id' : 'en')}
        aria-label={t('umum.bahasa')}
        title={t('umum.bahasa')}
        className={cn(
          'relative flex h-[26px] w-[51px] shrink-0 items-center rounded-full bg-white/15 ring-1 ring-white/30 px-1.5 text-[9px] font-bold uppercase text-white transition-colors',
          lang === 'en' ? 'justify-start' : 'justify-end',
        )}
      >
        <span>{lang}</span>
        <span
          className={cn(
            'absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-white shadow transition-all',
            lang === 'en' ? 'right-1' : 'left-1',
          )}
        />
      </button>

      {modalGantiPw && (
        <ModalGantiPassword
          sesi={sesi}
          onClose={() => setModalGantiPw(false)}
          onBerhasilLogout={onLogout}
        />
      )}
    </div>
  )
}
