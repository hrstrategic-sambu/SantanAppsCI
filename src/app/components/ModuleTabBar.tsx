import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/app/utils/cn'
import { useLang } from '@/app/context/LangContext'
import type { MenuAnak } from '@/app/navigation/menuConfig'

const PALET_SUBMENU = [
  {
    aktif: 'border-[#1E6091] bg-[#1E6091] text-white shadow-sm',
    nonaktif: 'border-[#B9D3E6] bg-[#F0F7FB] text-[#184E77] hover:border-[#8BB6D6] hover:bg-[#D2E6F4]',
    subWadah: 'border-[#CBE0EE] bg-[#F5FAFD]',
    subAktif: 'border-[#3B7CAD] bg-[#3B7CAD] text-white',
    subNonaktif: 'border-[#CBE0EE] bg-[#E8F3FA] text-[#1E5680] hover:bg-[#CFE5F5]',
  },
  {
    aktif: 'border-[#248277] bg-[#248277] text-white shadow-sm',
    nonaktif: 'border-[#B3D8D3] bg-[#EEF7F6] text-[#1B6259] hover:border-[#80C0B8] hover:bg-[#CBE7E2]',
    subWadah: 'border-[#C6E2DE] bg-[#F4FAF9]',
    subAktif: 'border-[#3B9A8E] bg-[#3B9A8E] text-white',
    subNonaktif: 'border-[#C6E2DE] bg-[#E5F4F1] text-[#1F6A61] hover:bg-[#CAEAE4]',
  },
  {
    aktif: 'border-[#B4652A] bg-[#B4652A] text-white shadow-sm',
    nonaktif: 'border-[#E6C7B0] bg-[#FDF5EE] text-[#8C4D1E] hover:border-[#D49F78] hover:bg-[#F4DDC8]',
    subWadah: 'border-[#EED7C4] bg-[#FEF9F4]',
    subAktif: 'border-[#C97E46] bg-[#C97E46] text-white',
    subNonaktif: 'border-[#EED7C4] bg-[#FBF0E4] text-[#8C4D1E] hover:bg-[#F4DFC9]',
  },
  {
    aktif: 'border-[#3F7A4D] bg-[#3F7A4D] text-white shadow-sm',
    nonaktif: 'border-[#B7D7BF] bg-[#F1F8F3] text-[#2F5D3A] hover:border-[#89BE95] hover:bg-[#D2E9D7]',
    subWadah: 'border-[#C8E1CE] bg-[#F5FBF6]',
    subAktif: 'border-[#579365] bg-[#579365] text-white',
    subNonaktif: 'border-[#C8E1CE] bg-[#E7F4EA] text-[#2F5D3A] hover:bg-[#CEE7D4]',
  },
  {
    aktif: 'border-[#3A5A8C] bg-[#3A5A8C] text-white shadow-sm',
    nonaktif: 'border-[#BBCBE2] bg-[#F2F6FB] text-[#2C456B] hover:border-[#8EA9D0] hover:bg-[#D5E2F2]',
    subWadah: 'border-[#CCD8EA] bg-[#F6F9FD]',
    subAktif: 'border-[#5273A6] bg-[#5273A6] text-white',
    subNonaktif: 'border-[#CCD8EA] bg-[#E9F0F9] text-[#2C456B] hover:bg-[#D3E1F2]',
  },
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
                  layout
                  initial={{ opacity: 0, x: -10, scale: 0.94 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -10, scale: 0.94 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className={cn(
                    'flex flex-wrap items-center gap-1 rounded-full border px-1.5 py-0.5 shadow-sm',
                    warna.subWadah,
                  )}
                >
                  {(tab.anak ?? []).map((sub) => {
                    return (
                      <NavLink
                        key={sub.to}
                        to={sub.to}
                        className={({ isActive }) =>
                          cn(
                            'whitespace-nowrap rounded-full border px-[11px] py-[3px] text-[10px] font-semibold transition-all duration-200',
                            isActive ? warna.subAktif : warna.subNonaktif,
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
