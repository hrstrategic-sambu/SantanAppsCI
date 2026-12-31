/** Konstanta & perhitungan lokal layar Penilaian Ideation (cermin BR-305/BR-306; server tetap penentu akhir). */

export const ASPEK_SKOR: Record<string, { kodeApi: 'problem_definition' | 'impact_scope' | 'roi'; catatan: string }> = {
  PROBLEM_DEFINITION: { kodeApi: 'problem_definition', catatan: 'catatan_problem_definition' },
  IMPACT_SCOPE: { kodeApi: 'impact_scope', catatan: 'catatan_impact_scope' },
  ROI_SEDERHANA: { kodeApi: 'roi', catatan: 'catatan_roi' },
}

export const KATEGORI_SAH = ['SS', 'QCC', 'QCP'] as const

export const AMBANG_REKOMENDASI = 80
export const AMBANG_REVISI = 65

/** NILAI = round((0,30·s1 + 0,30·s2 + 0,40·s3) / 5 × 100, 1) — BR-305 (server memverifikasi ulang). */
export function hitungNilaiLokal(s1: number, s2: number, s3: number): number {
  return Math.round(((0.3 * s1 + 0.3 * s2 + 0.4 * s3) / 5) * 100 * 10) / 10
}

export function rekomendasiLokal(nilai: number): string {
  if (nilai >= AMBANG_REKOMENDASI) return 'DIREKOMENDASIKAN'
  if (nilai >= AMBANG_REVISI) return 'PERLU_REVISI_PEMATANGAN'
  return 'TIDAK_DIREKOMENDASIKAN'
}
