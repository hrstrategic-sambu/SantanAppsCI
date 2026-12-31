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
  dokumentasi?: DokumentasiIde[]
}

/** Metadata lampiran yang sudah diunggah ke bucket `santan-lampiran`. */
export interface DokumentasiIde {
  path_storage: string
  nama_berkas: string
  ukuran_byte: number
  tipe_mime: string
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

/** POST /api/ide?action=lampiran-unggah — minta signed upload URL untuk satu berkas. */
export function mintaUrlUnggah(berkas: File) {
  return panggilApi<{ ok: true; path_storage: string; signed_url: string }>(apiUrl('ide', 'lampiran-unggah'), {
    method: 'POST',
    body: JSON.stringify({ nama_berkas: berkas.name, ukuran_byte: berkas.size, tipe_mime: berkas.type }),
  })
}

/** Unggah berkas langsung ke Supabase Storage memakai signed URL (tanpa melewati Serverless Function). */
export async function unggahKeStorage(signedUrl: string, berkas: File): Promise<boolean> {
  try {
    const res = await fetch(signedUrl, {
      method: 'PUT',
      headers: { 'Content-Type': berkas.type, 'x-upsert': 'false' },
      body: berkas,
    })
    return res.ok
  } catch {
    return false
  }
}
