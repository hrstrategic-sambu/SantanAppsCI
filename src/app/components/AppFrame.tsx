import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { Menu, X } from 'lucide-react'
import logoSG from '@/imports/Logo_Sambu_Group_transparent.png'
import HeaderMenu from '@/app/components/HeaderMenu'
import ModuleTabBar from '@/app/components/ModuleTabBar'
import TopbarActions from '@/app/components/TopbarActions'
import { bacaSesi, hapusSesi, simpanSesi } from '@/app/auth/session'
import { logoutServer, sesiServer, profilServer, type ProfilKaryawan } from '@/app/auth/api'
import { menuTerlihat, tabUntukPath } from '@/app/navigation/menuConfig'
import { useLang } from '@/app/context/LangContext'
import { cn } from '@/app/utils/cn'

/**
 * Kerangka aplikasi ala PA (AppFrame) — TANPA sidebar kiri.
 * Baris 1 header: logo + menu utama horizontal + aksi kanan (unit, tahun, notif, bahasa, pengguna).
 * Baris 2 header: pill bar sub-modul (ModuleRouteNav) bila halaman aktif punya sub-modul.
 */
export default function AppFrame() {
  const lokasi = useLocation()
  const navigate = useNavigate()
  const { t } = useLang()
  const [profil, setProfil] = useState<ProfilKaryawan | null>(null)
  const [galatProfil, setGalatProfil] = useState('')
  const [menuPonsel, setMenuPonsel] = useState(false)
  const [, setVersiSesi] = useState(0)

  // Sesi lokal hanya cache tampilan; sumber kebenaran = cookie HttpOnly di server (FR-AUTH-002).
  // Offline (preview tanpa /api) → tetap mode demo lokal.
  useEffect(() => {
    if (!bacaSesi()) return
    let batal = false
    void sesiServer().then((hasil) => {
      if (batal) return
      if (hasil.ok) {
        const p = hasil.data.pengguna
        simpanSesi({ idKaryawan: p.id_karyawan, nama: p.nama, unit: p.unit_usaha, peran: p.peran })
        setVersiSesi((v) => v + 1)
        void profilServer().then((hasilProfil) => {
          if (batal) return
          if (hasilProfil.ok) setProfil(hasilProfil.data)
          else if (!hasilProfil.offline) setGalatProfil(`${hasilProfil.kode}: ${hasilProfil.pesan}`)
        })
      } else if (!hasil.offline && hasil.kode.startsWith('E-AUTH')) {
        hapusSesi()
        navigate('/login', { replace: true })
      }
    })
    return () => {
      batal = true
    }
  }, [navigate])

  const sesi = bacaSesi()
  if (!sesi) {
    return <Navigate to="/login" replace state={{ from: lokasi.pathname }} />
  }

  const tabs = tabUntukPath(lokasi.pathname, sesi.peran)
  const menu = menuTerlihat(sesi.peran)

  const keluar = () => {
    // Cabut sesi server (FR-AUTH-003); kegagalan jaringan tidak menghalangi keluar lokal.
    void logoutServer()
    hapusSesi()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-gray-800">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-[0_4px_18px_#17294f0c]">
        <div className="flex h-16 items-center gap-1 bg-[linear-gradient(110deg,#142343,#213d70_62%,#174e65)] px-3 md:px-7">
          <Link to="/dashboard" className="flex shrink-0 items-center gap-2" aria-label="SANTAN">
            <img src={logoSG} alt="Sambu Group" className="h-8 object-contain brightness-0 invert" />
            <span className="hidden border-l border-white/25 pl-4 ml-2 text-base font-extrabold tracking-[0.18em] text-white sm:block">
              SANTAN
              <span className="block text-[9px] font-medium tracking-[0.13em] text-cyan-100">Continuous Improvement</span>
            </span>
          </Link>


          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              className="rounded-xl p-2 text-white hover:bg-white/10 lg:hidden"
              onClick={() => setMenuPonsel((v) => !v)}
              aria-label="Menu"
              aria-expanded={menuPonsel}
            >
              {menuPonsel ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <TopbarActions sesi={sesi} profil={profil} onLogout={keluar} />
          </div>
        </div>

        <HeaderMenu peran={sesi.peran} />

        {tabs.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50 px-4 py-2 md:px-6">
            <ModuleTabBar tabs={tabs} />
          </div>
        )}

        {menuPonsel && (
          <nav
            aria-label="Menu (ponsel)"
            className="max-h-[70vh] overflow-y-auto border-t border-slate-100 bg-slate-50 px-4 py-3 lg:hidden"
          >
            {menu.map((m) => {
              const Ikon = m.icon
              if (!m.anak || m.anak.length === 0) {
                return (
                  <Link
                    key={m.id}
                    to={m.to ?? '/dashboard'}
                    onClick={() => setMenuPonsel(false)}
                    className={cn(
                      'mb-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold',
                      lokasi.pathname === m.to
                        ? 'bg-[#1A284F] text-white'
                        : 'text-slate-700 hover:bg-[#F4F6FC]',
                    )}
                  >
                    <Ikon className="h-4 w-4" style={lokasi.pathname === m.to ? undefined : { color: m.iconColor }} />
                    {t(m.labelKey)}
                  </Link>
                )
              }
              return (
                <div key={m.id} className="mb-2">
                  <p className="flex items-center gap-2 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    <Ikon className="h-3.5 w-3.5" style={{ color: m.iconColor }} />
                    {t(m.labelKey)}
                  </p>
                  {(m.anak ?? []).map((a) => (
                    <Link
                      key={a.to}
                      to={a.to}
                      onClick={() => setMenuPonsel(false)}
                      className={cn(
                        'mb-1 block rounded-xl px-3 py-2 text-sm font-medium',
                        lokasi.pathname === a.to
                          ? 'bg-[#1A284F] text-white'
                          : 'text-slate-700 hover:bg-[#F4F6FC]',
                      )}
                    >
                      {t(a.labelKey)}
                    </Link>
                  ))}
                </div>
              )
            })}
          </nav>
        )}
      </header>

      <main className="min-w-0 flex-1 bg-white p-4 md:p-8">
        <Outlet context={{ profil, setProfil, galatProfil }} />
      </main>

      <footer className="shrink-0 border-t border-gray-100 py-3 text-center text-xs text-gray-400">
        {t('login.footer')}
      </footer>
    </div>
  )
}
