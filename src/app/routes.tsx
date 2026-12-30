import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import AppFrame from '@/app/components/AppFrame'
import LoginPage from '@/app/pages/LoginPage'
import DashboardPage from '@/app/pages/DashboardPage'
import AuditTrailPage from '@/app/pages/AuditTrailPage'
import PlaceholderPage from '@/app/pages/PlaceholderPage'
import { semuaRuteMenu } from '@/app/navigation/menuConfig'

/** Rute yang sudah punya halaman khusus; sisanya memakai PlaceholderPage. */
const RUTE_KHUSUS = new Set(['/dashboard', '/audit-trail'])

export default function AppRoutes() {
  const rutePlaceholder = semuaRuteMenu().filter((r) => !RUTE_KHUSUS.has(r.to))

  return (
    <BrowserRouter>
      <Routes>
        {/* Publik */}
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/cek-status"
          element={
            <PlaceholderPage
              judulKey="nav.ideation.status"
              sub="Halaman publik tanpa login (BR-302, FR-302) — menyusul bersama server /api."
              publik
            />
          }
        />

        {/* Terautentikasi (AppFrame: header menu atas + pill bar sub-modul) */}
        <Route element={<AppFrame />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/audit-trail" element={<AuditTrailPage />} />
          {rutePlaceholder.map((r) => (
            <Route key={r.to} path={r.to} element={<PlaceholderPage judulKey={r.labelKey} />} />
          ))}
          <Route path="*" element={<PlaceholderPage judulKey="umum.tidakDitemukan" sub="" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
