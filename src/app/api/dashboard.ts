import { kueriString, panggilApi } from '@/app/api/klien'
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
  return panggilApi<DataDashboard>(`/api/dashboard${kueriString({ tahun })}`)
}
