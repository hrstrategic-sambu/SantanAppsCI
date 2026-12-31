/** Aturan Poin & Hadiah (BR-601…BR-611). */

export const JENIS_POIN = ['MASUK', 'KOREKSI']
export const TAHAP_POIN = ['IDE', 'CHARTER', 'GAGAL', 'HASIL']
export const STATUS_PENUKARAN = ['DIAJUKAN', 'SIAP_DIAMBIL', 'DISERAHKAN', 'DIBATALKAN']

/** Nomor penukaran unik: TH-<tahun>-<base36 waktu> (kolom nomor unik di DB). */
export function nomorPenukaran(tahun: number): string {
  return `TH-${tahun}-${Date.now().toString(36).toUpperCase()}`
}

export function tahunSiklusSekarang(): number {
  return new Date().getFullYear()
}

/** Poin koreksi: bilangan bulat ≠ 0 dalam rentang kolom (-10000…10000) — BR-601. */
export function validasiPoinKoreksi(nilai: unknown): { poin: number | null; galat?: string } {
  const n = Number(nilai)
  if (!Number.isInteger(n)) return { poin: null, galat: 'poin harus bilangan bulat' }
  if (n === 0) return { poin: null, galat: 'poin tidak boleh 0' }
  if (n < -10000 || n > 10000) return { poin: null, galat: 'poin di luar rentang -10000…10000' }
  return { poin: n }
}

export interface TransisiPenukaran {
  dari: string[]
  ke: string
  butuhCatatan: boolean
  butuhProses: boolean
  butuhTanggalProses: boolean
}

/** Transisi status penukaran (BR-609): hanya maju satu langkah atau pembatalan bercatatan. */
export const TRANSISI_PENUKARAN: TransisiPenukaran[] = [
  { dari: ['DIAJUKAN'], ke: 'SIAP_DIAMBIL', butuhCatatan: false, butuhProses: true, butuhTanggalProses: false },
  { dari: ['SIAP_DIAMBIL'], ke: 'DISERAHKAN', butuhCatatan: false, butuhProses: true, butuhTanggalProses: true },
  { dari: ['DIAJUKAN', 'SIAP_DIAMBIL'], ke: 'DIBATALKAN', butuhCatatan: true, butuhProses: false, butuhTanggalProses: false },
]

export function cariTransisiPenukaran(dari: string, ke: string): TransisiPenukaran | null {
  return TRANSISI_PENUKARAN.find((t) => t.ke === ke && t.dari.includes(dari)) ?? null
}
