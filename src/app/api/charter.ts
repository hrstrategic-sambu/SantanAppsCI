import { apiUrl, panggilApi } from '@/app/api/klien'

export interface KriteriaCharter {
  kode: string
  nama: string
  bobot: number
  urutan: number
}

export interface CharterData {
  id: string
  business_case: string
  peluang_masalah: string
  goal_statement: string
  project_scope: string
  target_selesai: string
  target_mulai: string | null
  milestone: string | null
  link_presentasi: string | null
  versi: number
  dibuat_oleh: string
  dibuat_pada: string
  diperbarui_pada: string
}

export interface PresentasiRingkas {
  presentasi_ke: number
  tanggal_presentasi: string | null
  total_skor: number | null
  status_skor: string | null
  keputusan: string | null
  catatan: string | null
  diputuskan_oleh: string | null
  diputuskan_pada: string | null
}

export interface HasilCharter {
  idea_code: string
  kategori_project: string | null
  charter_wajib: boolean
  charter: CharterData | null
  kriteria: KriteriaCharter[]
  presentasi: PresentasiRingkas[]
}

/** GET /api/charter/{idea_code} — charter + 5 pilar + daftar presentasi. */
export function ambilCharter(ideaCode: string) {
  return panggilApi<HasilCharter>(apiUrl('charter', 'charter', { idea_code: ideaCode }))
}

export interface PayloadCharter {
  business_case: string
  peluang_masalah: string
  goal_statement: string
  project_scope: string
  target_selesai: string
  target_mulai?: string
  milestone?: string
  link_presentasi?: string
}

/** POST /api/charter/{idea_code} — buat / perbarui charter (versi naik saat revisi). */
export function simpanCharter(ideaCode: string, payload: PayloadCharter) {
  return panggilApi<{ ok: true; aksi: string; versi: number }>(
    apiUrl('charter', 'charter', { idea_code: ideaCode }),
    { method: 'POST', body: JSON.stringify(payload) },
  )
}

export interface PayloadPresentasi {
  presentasi_ke?: number
  tanggal_presentasi?: string
  skor: Array<{ kriteria_kode: string; skor: number }>
  keputusan: string
  catatan?: string
}

export interface HasilPresentasi {
  ok: true
  idea_code: string
  presentasi_ke: number
  total_skor: number
  status_skor: string
  keputusan: string
  rincian: Array<{ kode: string; nama: string; bobot: number; skor: number; nilai_pilar: number }>
  gerbang_dijalankan: { diperlukan: boolean; terbuka: boolean }
}

/** POST /api/charter/{idea_code}/presentasi — skor 5 pilar + keputusan panelis. */
export function nilaiPresentasi(ideaCode: string, payload: PayloadPresentasi) {
  return panggilApi<HasilPresentasi>(apiUrl('charter', 'presentasi', { idea_code: ideaCode }), {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
