import { NavLink } from 'react-router'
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

/**
 * Pill bar sub-modul dengan warna latar berbeda untuk tiap sub-menu
 * (palet biru/teal/hijau/perunggu profesional, tanpa warna pink/ungu).
 */
export default function ModuleTabBar({ tabs }: { tabs: MenuAnak[] }) {
  const { t } = useLang()
  if (tabs.length === 0) return null

  return (
    <nav aria-label="Sub-modul" className="flex flex-wrap items-center gap-2">
      {tabs.map((tab, i) => {
        const warna = PALET_SUBMENU[i % PALET_SUBMENU.length]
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
      })}
    </nav>
  )
}
