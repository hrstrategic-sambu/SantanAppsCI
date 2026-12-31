import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/app/utils/cn'
import { useLang } from '@/app/context/LangContext'
import { menuTerlihat, type Peran } from '@/app/navigation/menuConfig'

const KELAS_PIL_AKTIF = 'bg-[#1A284F] text-white shadow-sm'
const KELAS_PIL_NONAKTIF = 'text-slate-600 hover:bg-[#F4F6FC] hover:text-[#1A284F]'

/** Menu utama horizontal (menu bar header) dengan sub-menu dropdown. */
export default function HeaderMenu({ peran }: { peran: Peran[] }) {
  const { t } = useLang()
  const lokasi = useLocation()
  const [terbuka, setTerbuka] = useState<string | null>(null)
  const wadahRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setTerbuka(null)
  }, [lokasi.pathname])

  useEffect(() => {
    if (!terbuka) return
    const onDown = (e: MouseEvent) => {
      if (wadahRef.current && !wadahRef.current.contains(e.target as Node)) setTerbuka(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTerbuka(null)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [terbuka])

  const menu = menuTerlihat(peran)

  return (
    <nav ref={wadahRef} aria-label="Menu utama" className="hidden items-center gap-1 lg:flex">
      {menu.map((m) => {
        const Ikon = m.icon
        const aktifGrup =
          (m.anak ?? []).some((a) => lokasi.pathname === a.to || lokasi.pathname.startsWith(`${a.to}/`)) ||
          (m.to ? lokasi.pathname === m.to || lokasi.pathname.startsWith(`${m.to}/`) : false)

        if (!m.anak || m.anak.length === 0) {
          return (
            <NavLink
              key={m.id}
              to={m.to ?? '/dashboard'}
              className={cn(
                'flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
                aktifGrup ? KELAS_PIL_AKTIF : KELAS_PIL_NONAKTIF,
              )}
            >
              <Ikon className="h-4 w-4" style={aktifGrup ? undefined : { color: m.iconColor }} />
              {t(m.labelKey)}
            </NavLink>
          )
        }

        const buka = terbuka === m.id
        return (
          <div key={m.id} className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={buka}
              onClick={() => setTerbuka(buka ? null : m.id)}
              onMouseEnter={() => setTerbuka(m.id)}
              className={cn(
                'flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
                aktifGrup || buka ? KELAS_PIL_AKTIF : KELAS_PIL_NONAKTIF,
              )}
            >
              <Ikon className="h-4 w-4" style={aktifGrup || buka ? undefined : { color: m.iconColor }} />
              {t(m.labelKey)}
              <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', buka && 'rotate-180')} />
            </button>
            {buka && (
              <div
                role="menu"
                className="absolute left-0 top-full z-50 pt-2"
                onMouseLeave={() => setTerbuka(null)}
              >
                <div className="w-64 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                  {(m.anak ?? []).map((a) => (
                    <NavLink
                      key={a.to}
                      to={a.to}
                      role="menuitem"
                      className={({ isActive }) =>
                        cn(
                          'block rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-[#1A284F] text-white'
                            : 'text-slate-700 hover:bg-[#F4F6FC] hover:text-[#1A284F]',
                        )
                      }
                    >
                      {t(a.labelKey)}
                    </NavLink>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      })}
    </nav>
  )
}
