/** Aturan Implementasi / Tindak Lanjut (BR-311…BR-319). */

export const KENDALA_SAH = ['ANGGARAN', 'MATERIAL_SPAREPART', 'ORANG_SDM', 'BUTUH_DEPT_LAIN', 'LAINNYA']
export const PENYEBAB_SAH = [
  'TEKNIS_TIDAK_MEMUNGKINKAN',
  'BIAYA_ANGGARAN',
  'SDM_WAKTU',
  'PRIORITAS_BERUBAH',
  'DITOLAK_PANELIS_PIMPINAN',
  'LAINNYA',
]
export const PERAN_TIM_SAH = ['CI_SPONSOR', 'CI_ADVOCATE', 'KETUA', 'ANGGOTA', 'AHLI_PENDUKUNG']
export const STATUS_SAH = ['ANTRIAN', 'PERSIAPAN_PERSETUJUAN', 'DIJALANKAN', 'SELESAI', 'DITUNDA', 'DITUTUP']

/** State machine transisi (FR-IMP-002). */
const TRANSISI: Record<string, string[]> = {
  ANTRIAN: ['PERSIAPAN_PERSETUJUAN', 'DITUNDA', 'DITUTUP'],
  PERSIAPAN_PERSETUJUAN: ['DIJALANKAN', 'DITUNDA', 'DITUTUP'],
  DIJALANKAN: ['SELESAI', 'DITUNDA', 'DITUTUP'],
  DITUNDA: ['ANTRIAN', 'PERSIAPAN_PERSETUJUAN', 'DIJALANKAN', 'DITUTUP'],
  SELESAI: [],
  DITUTUP: [],
}

export function transisiDiizinkan(dari: string | null, ke: string): boolean {
  if (!dari) return ke === 'ANTRIAN'
  return (TRANSISI[dari] ?? []).includes(ke)
}

/** Daftar status tujuan yang sah dari status saat ini (untuk detail galat E-IMP-001). */
export function daftarTransisi(dari: string | null): string[] {
  if (!dari) return ['ANTRIAN']
  return TRANSISI[dari] ?? []
}

export interface BarisTim {
  peran_tim: string
}

export interface GerbangTim {
  lengkap: boolean
  alasan: string[]
  inti: number
  batasMin: number
  batasMaks: number
  jumlah: Record<string, number>
}

/** Gerbang tim (FR-IMP-004, BR-316): komposisi + ukuran inti per kategori. */
export function hitungGerbangTim(kategori: string | null, tim: BarisTim[]): GerbangTim {
  const jumlah: Record<string, number> = { CI_SPONSOR: 0, CI_ADVOCATE: 0, KETUA: 0, ANGGOTA: 0, AHLI_PENDUKUNG: 0 }
  for (const t of tim) if (t.peran_tim in jumlah) jumlah[t.peran_tim] += 1

  const inti = jumlah.KETUA + jumlah.ANGGOTA
  const batas: Record<string, [number, number]> = { SS: [1, 3], QCC: [3, 8], QCP: [3, 10] }
  const [batasMin, batasMaks] = batas[kategori ?? ''] ?? [1, 20]

  const alasan: string[] = []
  if (jumlah.CI_SPONSOR !== 1) alasan.push('CI SPONSOR wajib tepat 1 (BR-316)')
  if (jumlah.CI_ADVOCATE > 1) alasan.push('CI ADVOCATE maksimal 1 (BR-316)')
  if (jumlah.KETUA !== 1) alasan.push('KETUA wajib tepat 1 (BR-316)')
  if (jumlah.ANGGOTA > 20) alasan.push('ANGGOTA maksimal 20 (BR-316)')
  if (jumlah.AHLI_PENDUKUNG > 10) alasan.push('AHLI PENDUKUNG maksimal 10 (BR-316)')
  if (kategori && inti < batasMin) alasan.push(`Ukuran inti (KETUA+ANGGOTA) minimal ${batasMin} untuk ${kategori} (BR-316)`)
  if (kategori && inti > batasMaks) alasan.push(`Ukuran inti (KETUA+ANGGOTA) maksimal ${batasMaks} untuk ${kategori} (BR-316)`)

  return { lengkap: alasan.length === 0, alasan, inti, batasMin, batasMaks, jumlah }
}

/** Umur antrean (hari) + label aging (FR-IMP-005, BR-317). */
export function umurAntrean(antreanSejak: string | null, status: string | null): { hari: number | null; label: string | null } {
  if (!antreanSejak || status !== 'ANTRIAN') return { hari: null, label: null }
  const mulai = new Date(antreanSejak).getTime()
  if (Number.isNaN(mulai)) return { hari: null, label: null }
  const hari = Math.floor((Date.now() - mulai) / 86_400_000)
  const label = hari > 183 ? 'wajib_diputuskan' : hari > 91 ? 'perlu_dibahas' : 'normal'
  return { hari, label }
}
