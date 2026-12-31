import { NavLink } from 'react-router'
import { cn } from '@/app/utils/cn'
import { useLang } from '@/app/context/LangContext'
import type { MenuAnak } from '@/app/navigation/menuConfig'

/**
 * Pill bar sub-modul (pola `ModuleRouteNav` PA):
 * aktif = navy solid, nonaktif = slate lembut. Tanpa warna ungu/pink.
 */
export default function ModuleTabBar({ tabs }: { tabs: MenuAnak[] }) {
  const { t } = useLang()
  if (tabs.length === 0) return null

  return (
    <nav aria-label="Sub-modul" className="flex flex-wrap items-center gap-2">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            cn(
              'rounded-full border px-4 py-1.5 text-xs font-semibold transition-all',
              isActive
                ? 'border-[#1A284F] bg-[#1A284F] text-white shadow-sm'
                : 'border-[#C6D8E0] bg-white/85 text-[#1A284F] hover:border-[#9FB8C4] hover:bg-white',
            )
          }
        >
          {t(tab.labelKey)}
        </NavLink>
      ))}
    </nav>
  )
}
