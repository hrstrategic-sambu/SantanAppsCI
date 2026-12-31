/** Aturan laporan hasil & saving (BR-501…BR-507, FR-HSL-001…005) — fungsi murni. */

export const ASPEK_SAH = ['QUALITY', 'COST', 'DELIVERY', 'SAFETY', 'MORALE', 'PRODUCTIVITY', 'ENVIRONMENT', 'IMAGE']
export const CAPAIAN_SAH = ['TERCAPAI', 'SEBAGIAN', 'BELUM']
export const JENIS_KOMPONEN_SAH = ['HARD', 'SOFT']
export const STATUS_LAPORAN_SAH = ['DRAF', 'DIKIRIM', 'TERVERIFIKASI', 'KOREKSI']
/** Tim hanya boleh mengubah laporan berstatus DRAF atau KOREKSI (FR-HSL-001). */
export const STATUS_BOLEH_UBAH = ['DRAF', 'KOREKSI']

/** Bulatkan ke 2 desimal (menjaga kesamaan constraint net = gross − biaya). */
export function bulat2(n: number): number {
  return Math.round(n * 100) / 100
}

/** Angka non-negatif finite (2 desimal) atau null bila tidak sah. */
export function angkaValid(nilai: unknown): number | null {
  if (nilai === undefined || nilai === null || String(nilai).trim() === '') return null
  const v = Number(nilai)
  if (!Number.isFinite(v) || v < 0) return null
  return bulat2(v)
}

/** Gross Klaim = Σ klaim komponen; Net Klaim = Gross − Biaya Implementasi − Biaya Rutin tahun 1 (BR-504). */
export function hitungKlaim(
  klaim: number[],
  biayaImplementasi: number,
  biayaRutinTahun1: number,
): { gross_klaim: number; net_klaim: number } {
  const gross = bulat2(klaim.reduce((a, b) => a + b, 0))
  return { gross_klaim: gross, net_klaim: bulat2(gross - biayaImplementasi - biayaRutinTahun1) }
}

/**
 * Net Terverifikasi = Σ nilai_terverifikasi − Biaya Implementasi − Biaya Rutin tahun 1 (BR-504/506).
 */
export function hitungTerverifikasi(
  terverifikasi: number[],
  biayaImplementasi: number,
  biayaRutinTahun1: number,
): { gross_terverifikasi: number; net_terverifikasi: number } {
  const gross = bulat2(terverifikasi.reduce((a, b) => a + b, 0))
  return { gross_terverifikasi: gross, net_terverifikasi: bulat2(gross - biayaImplementasi - biayaRutinTahun1) }
}

export type JenisSavingTotal = 'NON_FINANSIAL' | 'HARD' | 'SOFT' | 'CAMPURAN'

/**
 * BR-506: `NON_FINANSIAL` bila tanpa saving / semua nilai terverifikasi 0; `HARD` bila semua
 * komponen terverifikasi > 0 berjenis HARD; `SOFT` bila semua SOFT; selain itu `CAMPURAN`.
 */
export function jenisSavingDari(
  komponen: Array<{ nilai_terverifikasi: number | null; jenis: string | null }>,
  tanpaSaving: boolean,
): JenisSavingTotal {
  if (tanpaSaving) return 'NON_FINANSIAL'
  const bernilai = komponen.filter((k) => k.nilai_terverifikasi !== null && Number(k.nilai_terverifikasi) > 0)
  if (bernilai.length === 0) return 'NON_FINANSIAL'
  const adaHard = bernilai.some((k) => k.jenis === 'HARD')
  const adaSoft = bernilai.some((k) => k.jenis === 'SOFT')
  if (adaHard && adaSoft) return 'CAMPURAN'
  return adaHard ? 'HARD' : 'SOFT'
}
