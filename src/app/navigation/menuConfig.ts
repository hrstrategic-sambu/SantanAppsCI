import type { LucideIcon } from 'lucide-react'
import {
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  Database,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  Lightbulb,
  ListTodo,
  Settings,
  Trophy,
  UserRound,
} from 'lucide-react'

/** Peran aplikasi SANTAN (PR-102, BR-105) — sama dengan enum `peran_aplikasi` di database. */
export type Peran =
  | 'KARYAWAN'
  | 'PIC_DEPARTEMEN'
  | 'CI_ADVOCATE'
  | 'PANELIS'
  | 'KOMITE'
  | 'FINANCE'
  | 'ADMINISTRATOR'

export interface MenuAnak {
  labelKey: string
  to: string
  peran?: Peran[]
  anak?: MenuAnak[]
}

export interface MenuUtama {
  id: string
  labelKey: string
  /** Diisi bila menu langsung menuju halaman (tanpa sub-menu). */
  to?: string
  icon: LucideIcon
  /** Warna ikon saat menu tidak aktif (mengikuti palet menu warna-warni). */
  iconColor?: string
  peran?: Peran[]
  anak?: MenuAnak[]
}

/**
 * Struktur menu utama (menu bar di header) + sub-menu dropdown.
 * Dipetakan dari BRD F-01…F-19; menu "Audit Trail" berdiri sendiri di level atas (FR-104).
 */
export const MENU_UTAMA: MenuUtama[] = [
  { id: 'dashboard', labelKey: 'nav.dashboard', to: '/dashboard', icon: LayoutDashboard, iconColor: '#4E5680' },
  { id: 'profil', labelKey: 'nav.profil', to: '/profil', icon: UserRound, iconColor: '#1E6091' },
  {
    id: 'ideation',
    labelKey: 'nav.ideation',
    icon: Lightbulb,
    iconColor: '#C86D3B',
    anak: [
      { labelKey: 'nav.ideation.form', to: '/ideation/form' },
      {
        labelKey: 'nav.ideation.penilaian',
        to: '/ideation/penilaian',
        peran: ['PIC_DEPARTEMEN', 'CI_ADVOCATE', 'KOMITE'],
      },
      { labelKey: 'nav.ideation.status', to: '/ideation/status' },
    ],
  },
  {
    id: 'implementasi',
    labelKey: 'nav.implementasi',
    icon: ListTodo,
    iconColor: '#6F9245',
    peran: ['PIC_DEPARTEMEN', 'CI_ADVOCATE', 'KOMITE'],
    anak: [
      { labelKey: 'nav.implementasi.kanban', to: '/implementasi/kanban' },
      { labelKey: 'nav.implementasi.tim', to: '/implementasi/tim' },
      { labelKey: 'nav.implementasi.aging', to: '/implementasi/aging' },
    ],
  },
  {
    id: 'charter',
    labelKey: 'nav.charter',
    icon: ClipboardList,
    iconColor: '#268696',
    peran: ['PIC_DEPARTEMEN', 'CI_ADVOCATE', 'PANELIS', 'KOMITE'],
    anak: [
      { labelKey: 'nav.charter.charter', to: '/charter/project-charter' },
      { labelKey: 'nav.charter.presentasi', to: '/charter/presentasi' },
      { labelKey: 'nav.charter.penilaianAkhir', to: '/charter/penilaian-akhir' },
      { labelKey: 'nav.charter.beritaAcara', to: '/charter/berita-acara' },
    ],
  },
  {
    id: 'hasil',
    labelKey: 'nav.hasil',
    icon: ClipboardCheck,
    iconColor: '#2D7E69',
    peran: ['PIC_DEPARTEMEN', 'CI_ADVOCATE', 'KOMITE', 'FINANCE'],
    anak: [
      { labelKey: 'nav.hasil.laporan', to: '/hasil/laporan' },
      {
        labelKey: 'nav.hasil.verifikasi',
        to: '/hasil/verifikasi',
        peran: ['KOMITE', 'FINANCE'],
      },
    ],
  },
  {
    id: 'poin',
    labelKey: 'nav.poin',
    icon: Trophy,
    iconColor: '#B6504B',
    anak: [
      { labelKey: 'nav.poin.buku', to: '/poin/buku' },
      { labelKey: 'nav.poin.katalog', to: '/poin/katalog' },
      { labelKey: 'nav.poin.penukaran', to: '/poin/penukaran' },
      { labelKey: 'nav.poin.koreksi', to: '/poin/koreksi', peran: ['KOMITE'] },
      { labelKey: 'nav.poin.standar', to: '/poin/standar', peran: ['KOMITE', 'ADMINISTRATOR'] },
    ],
  },
  {
    id: 'rekap',
    labelKey: 'nav.rekap',
    icon: FileSpreadsheet,
    iconColor: '#3F6C9E',
    peran: ['KOMITE', 'ADMINISTRATOR'],
    anak: [
      { labelKey: 'nav.rekap.rekap', to: '/rekap/capaian' },
      { labelKey: 'nav.rekap.ekspor', to: '/rekap/ekspor' },
      { labelKey: 'nav.rekap.kirim', to: '/rekap/kirim' },
    ],
  },
  {
    id: 'referensi',
    labelKey: 'nav.referensi',
    icon: BookOpen,
    iconColor: '#5A6577',
    peran: ['ADMINISTRATOR', 'KOMITE'],
    anak: [
      { labelKey: 'nav.referensi.dokumen', to: '/referensi/dokumen' },
      { labelKey: 'nav.referensi.pengaturan', to: '/referensi/pengaturan' },
      { labelKey: 'nav.referensi.kriteria', to: '/referensi/kriteria' },
    ],
  },
  {
    id: 'pengaturan',
    labelKey: 'nav.pengaturan',
    icon: Settings,
    iconColor: '#42628F',
    peran: ['KOMITE', 'ADMINISTRATOR'],
    anak: [
      {
        labelKey: 'nav.master',
        to: '/master',
        anak: [
          { labelKey: 'nav.master.karyawan', to: '/master/karyawan' },
          { labelKey: 'nav.master.kpi', to: '/master/kpi' },
          { labelKey: 'nav.master.pelatihan', to: '/master/pelatihan' },
          { labelKey: 'nav.master.groupUnit', to: '/master/group-unit' },
          { labelKey: 'nav.master.idProjectScore', to: '/master/id-project-score' },
          { labelKey: 'nav.master.katalogHadiahPoint', to: '/master/katalog-hadiah-point' },
        ],
      },
      {
        labelKey: 'nav.pengaturan.pengguna',
        to: '/pengaturan/pengguna',
        anak: [
          { labelKey: 'nav.pengaturan.pengguna.manajemen', to: '/pengaturan/pengguna/manajemen' },
          { labelKey: 'nav.pengaturan.pengguna.akses', to: '/pengaturan/pengguna/akses' },
          { labelKey: 'nav.pengaturan.pengguna.menu', to: '/pengaturan/pengguna/menu' },
        ],
      },
      { labelKey: 'nav.pengaturan.syncData', to: '/pengaturan/sync-data' },
      { labelKey: 'nav.pengaturan.arsip', to: '/pengaturan/arsip' },
      { labelKey: 'nav.audit', to: '/audit-trail' },
    ],
  },
]

function bolehAkses(peranDimiliki: Peran[], butuh?: Peran[]): boolean {
  if (!butuh || butuh.length === 0) return true
  return butuh.some((p) => peranDimiliki.includes(p))
}

/** Filter menu sesuai peran pengguna (BR-102/BR-105). */
export function menuTerlihat(peranDimiliki: Peran[], daftar: MenuUtama[] = MENU_UTAMA): MenuUtama[] {
  return daftar
    .filter((m) => bolehAkses(peranDimiliki, m.peran))
    .map((m) => ({
      ...m,
      anak: m.anak
        ?.filter((a) => bolehAkses(peranDimiliki, a.peran))
        .map((a) => ({
          ...a,
          anak: a.anak?.filter((s) => bolehAkses(peranDimiliki, s.peran)),
        })),
    }))
    .filter((m) => Boolean(m.to) || (m.anak ? m.anak.length > 0 : false))
}

/** Semua rute anak (untuk registrasi placeholder route). */
export function semuaRuteMenu(): { to: string; labelKey: string }[] {
  const hasil: { to: string; labelKey: string }[] = []
  for (const m of MENU_UTAMA) {
    if (m.to) hasil.push({ to: m.to, labelKey: m.labelKey })
    for (const a of m.anak ?? []) {
      hasil.push({ to: a.to, labelKey: a.labelKey })
      for (const s of a.anak ?? []) hasil.push({ to: s.to, labelKey: s.labelKey })
    }
  }
  return hasil
}

function pathCocok(pathname: string, item: MenuAnak): boolean {
  if (pathname === item.to || pathname.startsWith(`${item.to}/`)) return true
  return (item.anak ?? []).some((s) => pathCocok(pathname, s))
}

/** Sub-menu (pill bar) yang relevan untuk pathname aktif. */
export function tabUntukPath(pathname: string, peranDimiliki: Peran[]): MenuAnak[] {
  const menu = menuTerlihat(peranDimiliki).find((m) =>
    (m.anak ?? []).some((a) => pathCocok(pathname, a)),
  )
  return menu?.anak ?? []
}
