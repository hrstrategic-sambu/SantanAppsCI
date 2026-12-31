/** Aturan penilaian ideation (BR-304, BR-305, BR-306, BR-307, BR-309). */

export type Rekomendasi = 'DIREKOMENDASIKAN' | 'PERLU_REVISI_PEMATANGAN' | 'TIDAK_DIREKOMENDASIKAN'

export interface JawabanGate {
  jawaban: boolean
  catatan: string | null
}

export function bacaJawabanGate(nilai: unknown): Map<string, JawabanGate> {
  const peta = new Map<string, JawabanGate>()
  const mentah = Array.isArray(nilai) ? (nilai as unknown[]) : []
  for (const item of mentah) {
    const g = (item ?? {}) as { kriteria_kode?: unknown; jawaban?: unknown; catatan?: unknown }
    const kode = String(g.kriteria_kode ?? '').toUpperCase()
    if (typeof g.jawaban !== 'boolean') continue
    peta.set(kode, {
      jawaban: g.jawaban,
      catatan: typeof g.catatan === 'string' && g.catatan.trim() ? g.catatan.trim() : null,
    })
  }
  return peta
}

export function skorValid(nilai: unknown): number | null {
  const n = Number(nilai)
  if (!Number.isInteger(n) || n < 1 || n > 5) return null
  return n
}

/** NILAI = round((0,30·s1 + 0,30·s2 + 0,40·s3) / 5 × 100, 1 desimal) — BR-305. */
export function hitungNilai(s1: number, s2: number, s3: number): number {
  return Math.round(((0.3 * s1 + 0.3 * s2 + 0.4 * s3) / 5) * 100 * 10) / 10
}

export function pilihRekomendasi(nilai: number, tDirekomendasi: number, tPerluRevisi: number): Rekomendasi {
  if (nilai >= tDirekomendasi) return 'DIREKOMENDASIKAN'
  if (nilai >= tPerluRevisi) return 'PERLU_REVISI_PEMATANGAN'
  return 'TIDAK_DIREKOMENDASIKAN'
}

export interface Ambang {
  tDirekomendasi: number
  tPerluRevisi: number
  tAntrean: number
}

/** Baca ambang dari `pengaturan_sistem`; nilai tak tersedia → default BRD (80 / 65 / 65). */
export function ringkasAmbang(baris: Array<{ kunci: string; nilai: unknown }> | null | undefined): Ambang {
  const peta: Record<string, number> = {}
  for (const r of baris ?? []) peta[r.kunci] = Number(r.nilai)
  const ambil = (kunci: string, bawaan: number): number => (Number.isFinite(peta[kunci]) ? peta[kunci] : bawaan)
  return {
    tDirekomendasi: ambil('ideation.ambang_direkomendasikan', 80),
    tPerluRevisi: ambil('ideation.ambang_perlu_revisi', 65),
    tAntrean: ambil('ideation.ambang_masuk_antrean', 65),
  }
}
