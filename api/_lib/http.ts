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
