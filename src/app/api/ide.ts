import { apiUrl, panggilApi } from '@/app/api/klien'

export interface TargetIde {
  aspek: string
  target: string
}

export interface PayloadIde {
  judul: string
  scope_area?: string
  deskripsi_kondisi: string
  dampak_masalah: string
  penyebab_akar_masalah: string
  usulan_perbaikan: string
  perkiraan_biaya?: number | null
  target: TargetIde[]
}

export interface HasilBuatIde {
  ok: true
  idea_code: string
  ide_id: string
  tahun_siklus: number
  kode_dept: string
  status: string | null
}

/** POST /api/ide — FR-IDE-001/002 (kirim ide baru → IDEA CODE). */
export function buatIde(payload: PayloadIde) {
  return panggilApi<HasilBuatIde>(apiUrl('ide', 'ide'), { method: 'POST', body: JSON.stringify(payload) })
}

export interface BarisIdeSaya {
  idea_code: string
  tahun_siklus: number
  judul: string
  status: string | null
  kategori_project: string | null
  gagal: boolean
  antrean_sejak: string | null
  dikirim_pada: string
  diperbarui_pada: string
}

/** GET /api/ide — daftar ide milik pengguna sesi (maks 100). */
export function daftarIdeSaya() {
  return panggilApi<{ baris: BarisIdeSaya[] }>(apiUrl('ide', 'ide'))
}
