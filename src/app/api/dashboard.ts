import { apiUrl, panggilApi } from '@/app/api/klien'
import type { BarisPeringkat, SeriBulanan } from '@/app/data/demoDashboard'

export interface RingkasanDashboard {
  total_ide: number
  direkomendasikan: number
  proyek_dijalankan: number
  proyek_selesai: number
  saving_terverifikasi: number
  partisipasi: number
  karyawan_aktif: number
}

export interface StatusProyekApi {
  dijalankan: number
  persiapan: number
  ditunda: number
  menunggu_penilaian_akhir: number
  selesai: number
  ditutup: number
}

export interface AgingApi {
  b0_3: number
  b3_6: number
  b6_plus: number
}

export interface DataDashboard {
  tahun: number
  ringkasan: RingkasanDashboard
  ide_per_bulan: SeriBulanan[]
  status_proyek: StatusProyekApi
  aging: AgingApi
  saving_per_unit: Record<string, number>
  peringkat_unit: BarisPeringkat[]
  catatan: string[]
}

/** GET /api/dashboard — agregasi nyata Dashboard (FR-108/FR-801; saving hanya TERVERIFIKASI BR-507). */
export function ambilDashboard(tahun?: number) {
  return panggilApi<DataDashboard>(apiUrl('dashboard', 'dashboard', { tahun }))
}

export interface NotifikasiRingkas {
  id: string
  jenis: string
  ide_id: string | null
  pesan: string
  dibuat_pada: string
  dibaca_pada: string | null
}

/** GET /api/dashboard?action=notifikasi — notifikasi perlu tindakan untuk pengguna sesi (BR-802). */
export function ambilNotifikasi() {
  return panggilApi<{ belum_dibaca: number; baris: NotifikasiRingkas[] }>(apiUrl('dashboard', 'notifikasi'))
}

export interface BarisAuditServer {
  id: string
  waktu: string
  pelaku_id_karyawan: string | null
  pelaku_nama: string | null
  pelaku_peran: string[] | string | null
  modul: string
  entitas: string
  entitas_id: string | null
  aksi: string
  nilai_sebelum: unknown
  nilai_sesudah: unknown
  alasan: string | null
}

/** GET /api/dashboard?action=audit — audit trail berfilter + paginasi server (FR-AUDIT-003). */
export function daftarAudit(p: {
  cari?: string
  modul?: string
  aksi?: string
  dari?: string
  sampai?: string
  halaman: number
  ukuran: number
}) {
  return panggilApi<{ baris: BarisAuditServer[]; total: number; halaman: number; ukuran: number }>(
    apiUrl('dashboard', 'audit', { ...p }),
  )
}

/** Modul & aksi yang dicatat server (`catatAudit`) — opsi filter Audit Trail. */
export const MODUL_AUDIT_SERVER = [
  'AKSES', 'AUTH', 'BERITA_ACARA', 'CHARTER', 'EKSPOR', 'IDE', 'IMPLEMENTASI', 'KIRIM_POJS', 'KRITERIA', 'LAPORAN',
  'MASTER_KARYAWAN', 'MASTER_KPI', 'PENGATURAN', 'PENILAIAN_AKHIR', 'PENILAIAN_IDEATION', 'POIN', 'REKAP', 'SAVING', 'SESI',
]
export const AKSI_AUDIT_SERVER = [
  'AJUKAN_TUKAR', 'AKHIR_UBAH', 'BUAT', 'EKSPOR_POJS', 'FINAL', 'GAGAL_MASUK', 'GANTI_PASSWORD', 'HAPUS', 'HITUNG',
  'JADWALKAN', 'KEHADIRAN', 'KELUAR', 'KIRIM', 'KOREKSI', 'MASUK', 'NILAI', 'NILAI_PANELIS', 'PRESENTASI',
  'RESET_PASSWORD', 'SIMPAN', 'STATUS', 'TAMBAH', 'TAMBAH_PANELIS', 'TERAPKAN_POIN', 'TETAPKAN', 'UBAH',
  'UBAH_PENUKARAN', 'UBAH_PERAN', 'UBAH_STANDAR', 'UBAH_STATUS', 'UBAH_TIM', 'UNGGAH', 'VERIFIKASI',
]
