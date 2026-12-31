import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

export type Lang = 'id' | 'en'

type EntriKamus = { id: string; en: string }

const KAMUS: Record<string, EntriKamus> = {
  'app.tagline': { id: 'SANTAN - PORTAL IDE DAN INOVASI', en: 'SANTAN - PORTAL IDE DAN INOVASI' },
  'nav.dashboard': { id: 'Dashboard', en: 'Dashboard' },
  'nav.profil': { id: 'Profil', en: 'Profile' },
  'nav.ideation': { id: 'Ideation', en: 'Ideation' },
  'nav.implementasi': { id: 'Implementasi', en: 'Implementation' },
  'nav.charter': { id: 'Charter & Penilaian', en: 'Charter & Assessment' },
  'nav.hasil': { id: 'Hasil & Saving', en: 'Result & Saving' },
  'nav.poin': { id: 'Poin & Hadiah', en: 'Points & Rewards' },
  'nav.rekap': { id: 'Rekap & Ekspor', en: 'Recap & Export' },
  'nav.master': { id: 'Master', en: 'Master Data' },
  'nav.referensi': { id: 'Referensi', en: 'Reference' },
  'nav.audit': { id: 'Audit Trail', en: 'Audit Trail' },
  'nav.pengaturan': { id: 'Pengaturan', en: 'Settings' },
  'nav.pengaturan.pengguna': { id: 'Pengguna', en: 'Users' },
  'nav.pengaturan.pengguna.manajemen': { id: 'Manajemen Pengguna', en: 'User Management' },
  'nav.pengaturan.pengguna.akses': { id: 'Manajemen Akses', en: 'Access Management' },
  'nav.pengaturan.pengguna.menu': { id: 'Manajemen Menu', en: 'Menu Management' },
  'nav.pengaturan.syncData': { id: 'Sync Data', en: 'Data Sync' },
  'nav.pengaturan.arsip': { id: 'Arsip', en: 'Archive' },
  'nav.ideation.form': { id: 'Form Ideation', en: 'Ideation Form' },
  'nav.ideation.penilaian': { id: 'Penilaian Ideation', en: 'Ideation Assessment' },
  'nav.ideation.status': { id: 'Cek Status Ide', en: 'Check Idea Status' },
  'nav.implementasi.kanban': { id: 'Papan Kanban', en: 'Kanban Board' },
  'nav.implementasi.tim': { id: 'Tim Proyek', en: 'Project Team' },
  'nav.implementasi.aging': { id: 'Aging Antrean', en: 'Queue Aging' },
  'nav.charter.charter': { id: 'Project Charter', en: 'Project Charter' },
  'nav.charter.presentasi': { id: 'Presentasi & Sesi Panelis', en: 'Presentation & Panel Session' },
  'nav.charter.penilaianAkhir': { id: 'Penilaian Akhir', en: 'Final Assessment' },
  'nav.charter.beritaAcara': { id: 'Berita Acara', en: 'Official Report' },
  'nav.hasil.laporan': { id: 'Laporan Hasil', en: 'Result Report' },
  'nav.hasil.verifikasi': { id: 'Verifikasi Saving', en: 'Saving Verification' },
  'nav.poin.buku': { id: 'Buku Poin & Saldo', en: 'Points Ledger & Balance' },
  'nav.poin.katalog': { id: 'Katalog Hadiah', en: 'Reward Catalog' },
  'nav.poin.penukaran': { id: 'Penukaran Hadiah', en: 'Reward Redemption' },
  'nav.poin.koreksi': { id: 'Koreksi Poin', en: 'Point Correction' },
  'nav.poin.standar': { id: 'Standar Poin', en: 'Point Standards' },
  'nav.rekap.rekap': { id: 'Rekap Capaian CI', en: 'CI Achievement Recap' },
  'nav.rekap.ekspor': { id: 'Ekspor 16 Kolom POJS', en: 'POJS 16-Column Export' },
  'nav.rekap.kirim': { id: 'Kirim ke POJS', en: 'Send to POJS' },
  'nav.master.karyawan': { id: 'Master Karyawan', en: 'Employee Master' },
  'nav.master.kpi': { id: 'Master KPI', en: 'KPI Master' },
  'nav.master.pelatihan': { id: 'Pelatihan CI', en: 'CI Training' },
  'nav.master.groupUnit': { id: 'Group & Unit Usaha', en: 'Group & Business Units' },
  'nav.master.idProjectScore': { id: 'ID Project & Score', en: 'Project ID & Score' },
  'nav.master.katalogHadiahPoint': { id: 'Katalog Hadiah & Point', en: 'Reward & Point Catalog' },
  'nav.referensi.dokumen': { id: 'Dokumen & Template', en: 'Documents & Templates' },
  'nav.referensi.pengaturan': { id: 'Pengaturan & Pengingat', en: 'Settings & Reminders' },
  'nav.referensi.kriteria': { id: 'Kriteria Charter & Akhir', en: 'Charter & Final Criteria' },
  'umum.tahunSiklus': { id: 'Tahun Siklus', en: 'Cycle Year' },
  'umum.notifikasi': { id: 'Notifikasi', en: 'Notifications' },
  'umum.keluar': { id: 'Keluar', en: 'Sign out' },
  'umum.bahasa': { id: 'Bahasa', en: 'Language' },
  'umum.segera': { id: 'Halaman ini akan segera tersedia.', en: 'This page is coming soon.' },
  'umum.tidakDitemukan': { id: 'Halaman tidak ditemukan', en: 'Page not found' },
  'login.pilihUnit': { id: 'Pilih unit usaha untuk melanjutkan', en: 'Select a business unit to continue' },
  'login.idKaryawan': { id: 'ID Karyawan', en: 'Employee ID' },
  'login.pin': { id: '4 digit terakhir NIK', en: 'Last 4 digits of NIK' },
  'login.masuk': { id: 'Masuk', en: 'Sign in' },
  'login.kembali': { id: 'Ganti unit usaha', en: 'Change business unit' },
  'login.hintPin': { id: 'Gunakan 4 karakter terakhir ID Karyawan.', en: 'Use the last 4 characters of your Employee ID.' },
  'login.errId': { id: 'ID Karyawan wajib diisi (minimal 4 karakter).', en: 'Employee ID is required (min 4 characters).' },
  'login.errPin': { id: '4 digit terakhir NIK tidak sesuai.', en: 'The last 4 digits of NIK do not match.' },
  'login.cekStatus': { id: 'Cek status ide saya', en: 'Check my idea status' },
  'login.footer': { id: 'Copyright ©2026 Sambu Group', en: 'Copyright ©2026 Sambu Group' },
  'audit.judul': { id: 'Audit Trail', en: 'Audit Trail' },
  'audit.sub': {
    id: 'Jejak audit append-only: siapa, kapan, apa, nilai sebelum → sesudah (BR-803).',
    en: 'Append-only audit trail: who, when, what, before → after value (BR-803).',
  },
}

interface NilaiLang {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (kunci: string) => string
}

const Ctx = createContext<NilaiLang | null>(null)

const KUNCI_LANG = 'santan_lang_v1'

function bacaLangAwal(): Lang {
  try {
    const v = localStorage.getItem(KUNCI_LANG)
    if (v === 'en' || v === 'id') return v
  } catch {
    /* abaikan */
  }
  return 'id'
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => bacaLangAwal())

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      localStorage.setItem(KUNCI_LANG, next)
    } catch {
      /* abaikan */
    }
  }, [])

  const t = useCallback(
    (kunci: string) => {
      const entri = KAMUS[kunci]
      if (!entri) return kunci
      return entri[lang]
    },
    [lang],
  )

  const nilai = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t])

  return <Ctx.Provider value={nilai}>{children}</Ctx.Provider>
}

export function useLang(): NilaiLang {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useLang harus dipakai di dalam <LangProvider>')
  return ctx
}
