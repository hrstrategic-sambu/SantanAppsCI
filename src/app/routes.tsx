import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import AppFrame from '@/app/components/AppFrame'
import LoginPage from '@/app/pages/LoginPage'
import DashboardPage from '@/app/pages/DashboardPage'
import ProfilPage from '@/app/pages/ProfilPage'
import AuditTrailPage from '@/app/pages/AuditTrailPage'
import CekStatusPage from '@/app/pages/CekStatusPage'
import MasterKaryawanPage from '@/app/pages/MasterKaryawanPage'
import IdeationFormPage from '@/app/pages/IdeationFormPage'
import IdeSayaPage from '@/app/pages/IdeSayaPage'
import PenilaianIdeationPage from '@/app/pages/PenilaianIdeationPage'
import ImplementasiPage from '@/app/pages/ImplementasiPage'
import CharterPage from '@/app/pages/CharterPage'
import SesiPanelisPage from '@/app/pages/SesiPanelisPage'
import PenilaianAkhirPage from '@/app/pages/PenilaianAkhirPage'
import BeritaAcaraPage from '@/app/pages/BeritaAcaraPage'
import LaporanHasilPage from '@/app/pages/LaporanHasilPage'
import VerifikasiSavingPage from '@/app/pages/VerifikasiSavingPage'
import KriteriaPage from '@/app/pages/KriteriaPage'
import PoinBukuPage from '@/app/pages/PoinBukuPage'
import PoinKatalogPage from '@/app/pages/PoinKatalogPage'
import PoinPenukaranPage from '@/app/pages/PoinPenukaranPage'
import PoinKoreksiPage from '@/app/pages/PoinKoreksiPage'
import PoinStandarPage from '@/app/pages/PoinStandarPage'
import RekapCapaianPage from '@/app/pages/RekapCapaianPage'
import RekapEksporPage from '@/app/pages/RekapEksporPage'
import RekapKirimPage from '@/app/pages/RekapKirimPage'
import PlaceholderPage from '@/app/pages/PlaceholderPage'
import { semuaRuteMenu } from '@/app/navigation/menuConfig'

/** Rute yang sudah punya halaman khusus; sisanya memakai PlaceholderPage. */
const RUTE_KHUSUS = new Set([
  '/dashboard',
  '/profil',
  '/audit-trail',
  '/master/karyawan',
  '/ideation/form',
  '/ideation/status',
  '/ideation/penilaian',
  '/implementasi/kanban',
  '/charter/project-charter',
  '/charter/presentasi',
  '/charter/penilaian-akhir',
  '/charter/berita-acara',
  '/hasil/laporan',
  '/hasil/verifikasi',
  '/referensi/kriteria',
  '/poin/buku',
  '/poin/katalog',
  '/poin/penukaran',
  '/poin/koreksi',
  '/poin/standar',
  '/rekap/capaian',
  '/rekap/ekspor',
  '/rekap/kirim',
])

export default function AppRoutes() {
  const rutePlaceholder = semuaRuteMenu().filter((r) => !RUTE_KHUSUS.has(r.to))

  return (
    <BrowserRouter>
      <Routes>
        {/* Publik */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cek-status" element={<CekStatusPage />} />

        {/* Terautentikasi (AppFrame: header menu atas + pill bar sub-modul) */}
        <Route element={<AppFrame />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/profil" element={<ProfilPage />} />
          <Route path="/audit-trail" element={<AuditTrailPage />} />
          <Route path="/master/karyawan" element={<MasterKaryawanPage />} />
          <Route path="/ideation/form" element={<IdeationFormPage />} />
          <Route path="/ideation/status" element={<IdeSayaPage />} />
          <Route path="/ideation/penilaian" element={<PenilaianIdeationPage />} />
          <Route path="/implementasi/kanban" element={<ImplementasiPage />} />
          <Route path="/charter/project-charter" element={<CharterPage />} />
          <Route path="/charter/presentasi" element={<SesiPanelisPage />} />
          <Route path="/charter/penilaian-akhir" element={<PenilaianAkhirPage />} />
          <Route path="/charter/berita-acara" element={<BeritaAcaraPage />} />
          <Route path="/hasil/laporan" element={<LaporanHasilPage />} />
          <Route path="/hasil/verifikasi" element={<VerifikasiSavingPage />} />
          <Route path="/referensi/kriteria" element={<KriteriaPage />} />
          <Route path="/poin/buku" element={<PoinBukuPage />} />
          <Route path="/poin/katalog" element={<PoinKatalogPage />} />
          <Route path="/poin/penukaran" element={<PoinPenukaranPage />} />
          <Route path="/poin/koreksi" element={<PoinKoreksiPage />} />
          <Route path="/poin/standar" element={<PoinStandarPage />} />
          <Route path="/rekap/capaian" element={<RekapCapaianPage />} />
          <Route path="/rekap/ekspor" element={<RekapEksporPage />} />
          <Route path="/rekap/kirim" element={<RekapKirimPage />} />
          {rutePlaceholder.map((r) => (
            <Route key={r.to} path={r.to} element={<PlaceholderPage judulKey={r.labelKey} />} />
          ))}
          <Route path="*" element={<PlaceholderPage judulKey="umum.tidakDitemukan" sub="" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
