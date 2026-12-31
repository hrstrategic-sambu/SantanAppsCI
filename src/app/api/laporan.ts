import { apiUrl, panggilApi } from '@/app/api/klien'

export interface KomponenSaving {
  id?: string
  no?: number
  komponen: string
  dasar_perhitungan: string
  link_data: string | null
  klaim: number | string
  nilai_terverifikasi?: number | string | null
  jenis?: string | null
}

export interface RealisasiTarget {
  id?: string
  aspek: string
  target: string | null
  sebelum: string | null
  sesudah: string | null
  capaian: string
}

export interface LaporanHasil {
  id: string
  ide_id: string
  status: string
  nomor_sop: string | null
  tanpa_saving: boolean
  biaya_implementasi: number | string
  biaya_rutin_tahun1: number | string
  gross_klaim: number | string | null
  net_klaim: number | string | null
  gross_terverifikasi: number | string | null
  net_terverifikasi: number | string | null
  jenis_saving: string | null
  dikirim_oleh: string | null
  dikirim_pada: string | null
  diverifikasi_oleh: string | null
  diverifikasi_pada: string | null
  catatan_verifikasi: string | null
}

export interface IdeLaporan {
  id: string
  idea_code: string
  judul: string
  kategori_project: string | null
  status: string | null
  nik: string
  tahun_siklus: number
}

export interface DetailLaporan {
  ide: IdeLaporan
  penilaian_akhir: { nilai_akhir: number | string; band_poin: string; ditetapkan_pada: string } | null
  laporan: LaporanHasil | null
  saving: KomponenSaving[]
  realisasi: RealisasiTarget[]
  siap_kirim: boolean
  boleh_ubah: boolean
}

/** GET /api/laporan/{idea_code} — laporan hasil & saving satu ide (FR-HSL-001/002). */
export function ambilLaporan(ideaCode: string) {
  return panggilApi<DetailLaporan>(apiUrl('hasil', 'laporan', { idea_code: ideaCode }))
}

export interface PayloadLaporan {
  aksi: 'SIMPAN' | 'KIRIM'
  nomor_sop?: string | null
  tanpa_saving?: boolean
  biaya_implementasi?: number
  biaya_rutin_tahun1?: number
  saving?: Array<{ komponen: string; dasar_perhitungan: string; link_data?: string | null; klaim: number }>
  realisasi?: Array<{ aspek: string; target?: string | null; sebelum?: string | null; sesudah?: string | null; capaian: string }>
}

/** POST /api/laporan/{idea_code} — simpan DRAF / kirim laporan (BR-501…BR-504). */
export function simpanLaporan(ideaCode: string, p: PayloadLaporan) {
  return panggilApi<{
    ok: true
    idea_code: string
    laporan_id: string
    status: string
    gross_klaim: number
    net_klaim: number
    jumlah_komponen: number
    jumlah_realisasi: number
    dikirim_pada: string | null
  }>(apiUrl('hasil', 'laporan', { idea_code: ideaCode }), { method: 'POST', body: JSON.stringify(p) })
}

export interface IdeVerifikasi {
  idea_code: string
  judul: string
  kategori_project: string | null
  status: string | null
}

export interface VerifikasiBaris extends Omit<LaporanHasil, 'ide_id'> {
  ide_id?: string
  ide: IdeVerifikasi | IdeVerifikasi[] | null
}

/** GET /api/verifikasi — antrean verifikasi saving (KOMITE/FINANCE). */
export function daftarVerifikasi(p: { status?: string; ukuran?: number } = {}) {
  return panggilApi<{ baris: VerifikasiBaris[] }>(apiUrl('hasil', 'verifikasi', { ...p }))
}

/** POST /api/verifikasi/{idea_code} — TERVERIFIKASI atau KOREKSI (BR-505/BR-506). */
export function verifikasiSaving(
  ideaCode: string,
  p: {
    keputusan: 'TERVERIFIKASI' | 'KOREKSI'
    catatan?: string
    komponen?: Array<{ id?: string; no?: number; nilai_terverifikasi: number; jenis: string }>
  },
) {
  return panggilApi<{
    ok: true
    idea_code: string
    status: string
    gross_terverifikasi: number | null
    net_terverifikasi: number | null
    jenis_saving: string | null
    catatan: string | null
    diverifikasi_pada: string
  }>(apiUrl('hasil', 'verifikasi-ide', { idea_code: ideaCode }), { method: 'POST', body: JSON.stringify(p) })
}

/** Label & kelas status laporan (FR-HSL-001). */
export const STATUS_LAPORAN: Record<string, string> = {
  DRAF: 'Draf',
  DIKIRIM: 'Dikirim',
  TERVERIFIKASI: 'Terverifikasi',
  KOREKSI: 'Koreksi',
}

export const KELAS_STATUS_LAPORAN: Record<string, string> = {
  DRAF: 'bg-[#EAEFF9] text-[#1E3A6E]',
  DIKIRIM: 'bg-[#FDF3E6] text-[#8A5A17]',
  TERVERIFIKASI: 'bg-[#E6F4EE] text-[#1E5C3A]',
  KOREKSI: 'bg-[#FBECE5] text-[#8A3B22]',
}

/** 8 aspek QCDSMPEI (enum `aspek_qcdsmpei`). */
export const ASPEK_QCDSMPEI: Array<{ kode: string; label: string }> = [
  { kode: 'QUALITY', label: 'Quality' },
  { kode: 'COST', label: 'Cost' },
  { kode: 'DELIVERY', label: 'Delivery' },
  { kode: 'SAFETY', label: 'Safety' },
  { kode: 'MORALE', label: 'Morale' },
  { kode: 'PRODUCTIVITY', label: 'Productivity' },
  { kode: 'ENVIRONMENT', label: 'Environment' },
  { kode: 'IMAGE', label: 'Image' },
]

export const CAPAIAN_TARGET: Array<{ kode: string; label: string }> = [
  { kode: 'TERCAPAI', label: 'Tercapai' },
  { kode: 'SEBAGIAN', label: 'Sebagian' },
  { kode: 'BELUM', label: 'Belum' },
]

export const JENIS_SAVING_LABEL: Record<string, string> = {
  NON_FINANSIAL: 'Non-finansial',
  HARD: 'Hard saving',
  SOFT: 'Soft saving',
  CAMPURAN: 'Campuran',
}

/** Ide ringkas dari embed `ide`. */
export function ideDariVerifikasi(ide: VerifikasiBaris['ide']): IdeVerifikasi | null {
  if (!ide) return null
  return Array.isArray(ide) ? (ide[0] ?? null) : ide
}
