import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/app/utils/cn'
import { useLang } from '@/app/context/LangContext'
import type { MenuAnak } from '@/app/navigation/menuConfig'

const PALET_SUBMENU = [
  { aktif: 'border-[#1E6091] bg-[#1E6091] text-white shadow-sm', nonaktif: 'border-[#C7DCEB] bg-[#F0F7FB] text-[#184E77] hover:bg-[#E1F0F8]' },
  { aktif: 'border-[#248277] bg-[#248277] text-white shadow-sm', nonaktif: 'border-[#C2E0DC] bg-[#EEF7F6] text-[#1B6259] hover:bg-[#DDEFEB]' },
  { aktif: 'border-[#B4652A] bg-[#B4652A] text-white shadow-sm', nonaktif: 'border-[#ECD3C0] bg-[#FDF5EE] text-[#8C4D1E] hover:bg-[#F9E9DB]' },
  { aktif: 'border-[#3F7A4D] bg-[#3F7A4D] text-white shadow-sm', nonaktif: 'border-[#C6DFCB] bg-[#F1F8F3] text-[#2F5D3A] hover:bg-[#E2F0E5]' },
  { aktif: 'border-[#3A5A8C] bg-[#3A5A8C] text-white shadow-sm', nonaktif: 'border-[#C9D6E8] bg-[#F2F6FB] text-[#2C456B] hover:bg-[#E4ECF6]' },
]

const PALET_SUBSUBMENU = [
  { aktif: 'border-[#0F766E] bg-[#0F766E] text-white', nonaktif: 'border-[#B9E2DD] bg-[#E8F6F4] text-[#0F5D57] hover:bg-[#D5EFEA]' },
  { aktif: 'border-[#1D4ED8] bg-[#1D4ED8] text-white', nonaktif: 'border-[#C5D6F8] bg-[#EDF3FE] text-[#1E3A8A] hover:bg-[#DCE8FD]' },
  { aktif: 'border-[#B45309] bg-[#B45309] text-white', nonaktif: 'border-[#F2D5B3] bg-[#FEF4E7] text-[#92400E] hover:bg-[#FDE8CF]' },
  { aktif: 'border-[#15803D] bg-[#15803D] text-white', nonaktif: 'border-[#BFE4CB] bg-[#ECF8F0] text-[#166534] hover:bg-[#D9F0E1]' },
  { aktif: 'border-[#0369A1] bg-[#0369A1] text-white', nonaktif: 'border-[#BAE0F5] bg-[#EAF5FC] text-[#0C4A6E] hover:bg-[#D7ECF9]' },
  { aktif: 'border-[#475569] bg-[#475569] text-white', nonaktif: 'border-[#CBD5E1] bg-[#F1F5F9] text-[#334155] hover:bg-[#E2E8F0]' },
]

/**
 * Pill bar sub-modul dengan warna latar berbeda untuk tiap sub-menu
 * (palet biru/teal/hijau/perunggu profesional, tanpa warna pink/ungu).
 * Sub-menu yang memiliki sub-sub-menu akan mengembangkannya di samping dengan motion lembut.
 */
export default function ModuleTabBar({ tabs }: { tabs: MenuAnak[] }) {
  const { t } = useLang()
  const lokasi = useLocation()
  const [terbuka, setTerbuka] = useState<string | null>(null)

  useEffect(() => {
    const indukAktif = tabs.find((tab) =>
      (tab.anak ?? []).some((s) => lokasi.pathname === s.to || lokasi.pathname.startsWith(`${s.to}/`)),
    )
    if (indukAktif) setTerbuka(indukAktif.to)
  }, [lokasi.pathname, tabs])

  if (tabs.length === 0) return null

  return (
    <nav aria-label="Sub-modul" className="flex flex-wrap items-center gap-2">
      {tabs.map((tab, i) => {
        const warna = PALET_SUBMENU[i % PALET_SUBMENU.length]
        const punyaAnak = Boolean(tab.anak && tab.anak.length > 0)
        const sedangTerbuka = terbuka === tab.to
        const anakAktif = (tab.anak ?? []).some(
          (s) => lokasi.pathname === s.to || lokasi.pathname.startsWith(`${s.to}/`),
        )

        if (!punyaAnak) {
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                cn(
                  'rounded-full border px-4 py-1.5 text-xs font-semibold transition-all',
                  isActive ? warna.aktif : warna.nonaktif,
                )
              }
            >
              {t(tab.labelKey)}
            </NavLink>
          )
        }

        return (
          <div key={tab.to} className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-expanded={sedangTerbuka}
              onClick={() => setTerbuka(sedangTerbuka ? null : tab.to)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all',
                sedangTerbuka || anakAktif ? warna.aktif : warna.nonaktif,
              )}
            >
              {t(tab.labelKey)}
              <ChevronRight
                className={cn('h-3.5 w-3.5 transition-transform duration-200', sedangTerbuka && 'rotate-90')}
              />
            </button>

            <AnimatePresence initial={false}>
              {sedangTerbuka && (
                <motion.div
                  initial={{ opacity: 0, x: -8, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -8, scale: 0.96 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-wrap items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/90 px-2 py-1 shadow-sm"
                >
                  {(tab.anak ?? []).map((sub, j) => {
                    const warnaSub = PALET_SUBSUBMENU[j % PALET_SUBSUBMENU.length]
                    return (
                      <NavLink
                        key={sub.to}
                        to={sub.to}
                        className={({ isActive }) =>
                          cn(
                            'whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-semibold transition-all',
                            isActive ? warnaSub.aktif : warnaSub.nonaktif,
                          )
                        }
                      >
                        {t(sub.labelKey)}
                      </NavLink>
                    )
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </nav>
  )
}
