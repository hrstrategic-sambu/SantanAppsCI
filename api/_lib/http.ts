import type { VercelRequest, VercelResponse } from '@vercel/node'

/** Pesan galat FRD §6 (FRD_SANTAN_ID.md) — format `{ error: { kode, pesan, detail } }`. */
const PESAN_GALAT: Record<string, string> = {
  'E-AUTH-001': 'ID Karyawan tidak ditemukan',
  'E-AUTH-002': 'Karyawan/akun tidak aktif',
  'E-AUTH-003': '4 digit NIK tidak sesuai',
  'E-AUTH-004': 'Sesi tidak valid atau kedaluwarsa',
  'E-RBAC-001': 'Tidak berwenang atas aksi ini',
  'E-AUDIT-001': 'Gagal mencatat audit',
  'E-SET-001': 'Nilai parameter tidak sesuai tipe',
  'E-KPI-001': 'Total BOBOT untuk PERAN harus 1,00',
  'E-KPI-003': 'TARGET harus lebih besar dari 0',
  'E-IDE-001': 'NIK tidak cocok dengan master karyawan',
  'E-IDE-002': 'Dokumentasi melebihi 5 MB / tipe tidak diizinkan',
  'E-IMP-001': 'Perubahan status tidak diizinkan',
  'E-IMP-002': 'Lesson Learned belum lengkap',
  'E-IMP-003': 'Komposisi/ukuran tim tidak sesuai kategori',
  'E-IMP-004': 'Tim belum lengkap',
  'E-IMP-005': 'Persetujuan panelis belum ada',
  'E-CHT-001': 'Kolom wajib charter kosong',
  'E-HSL-001': 'Syarat kirim laporan belum lengkap',
  'E-HSL-002': 'Catatan wajib untuk keputusan KOREKSI',
  'E-MK-001': 'Kolom wajib tidak ditemukan',
  'E-MK-010': 'Unggahan dibatalkan seluruhnya',
  'E-MK-011': 'Karyawan masih direferensikan transaksi',
  'E-REK-001': 'ID KARYAWAN duplikat dengan nama berbeda',
  'E-VAL-001': 'Permintaan tidak valid',
  'E-SRV-001': 'Kesalahan server',
}

const STATUS_GALAT: Record<string, number> = {
  'E-AUTH-001': 401,
  'E-AUTH-002': 403,
  'E-AUTH-003': 401,
  'E-AUTH-004': 401,
  'E-RBAC-001': 403,
  'E-AUDIT-001': 500,
  'E-SET-001': 400,
  'E-KPI-001': 409,
  'E-KPI-003': 422,
  'E-IDE-001': 422,
  'E-IDE-002': 413,
  'E-IMP-001': 409,
  'E-IMP-002': 422,
  'E-IMP-003': 422,
  'E-IMP-004': 409,
  'E-IMP-005': 409,
  'E-CHT-001': 422,
  'E-HSL-001': 422,
  'E-HSL-002': 422,
  'E-MK-001': 400,
  'E-MK-010': 500,
  'E-MK-011': 409,
  'E-REK-001': 422,
  'E-VAL-001': 400,
  'E-SRV-001': 500,
}

export function kirimJson(res: VercelResponse, status: number, data: unknown): void {
  res.setHeader('Cache-Control', 'no-store')
  res.status(status).json(data)
}

export function kirimGalat(
  res: VercelResponse,
  kode: string,
  detail?: Record<string, unknown>,
  pesan?: string,
): void {
  kirimJson(res, STATUS_GALAT[kode] ?? 400, {
    error: { kode, pesan: pesan ?? PESAN_GALAT[kode] ?? 'Permintaan tidak dapat diproses', detail: detail ?? {} },
  })
}

/** Metode tidak diizinkan → 405 (pakai kode E-VAL-001 dengan pesan khusus). */
export function tolakMetode(res: VercelResponse, diizinkan: string[]): void {
  res.setHeader('Allow', diizinkan.join(', '))
  kirimGalat(res, 'E-VAL-001', { metode_diizinkan: diizinkan }, `Metode tidak didukung. Gunakan: ${diizinkan.join(', ')}`)
}

export function ambilIp(req: VercelRequest): string | null {
  const fwd = req.headers['x-forwarded-for']
  if (typeof fwd === 'string' && fwd.length > 0) return fwd.split(',')[0].trim()
  return req.socket?.remoteAddress ?? null
}

export function kueri(req: VercelRequest, nama: string): string | undefined {
  const q = (req as unknown as { query?: Record<string, string | string[] | undefined> }).query ?? {}
  const v = q[nama]
  if (Array.isArray(v)) return v[0]
  return v
}

export function badan(req: VercelRequest): Record<string, unknown> {
  const b = (req as unknown as { body?: unknown }).body
  if (!b) return {}
  if (typeof b === 'string') {
    try {
      return JSON.parse(b) as Record<string, unknown>
    } catch {
      return {}
    }
  }
  return b as Record<string, unknown>
}
