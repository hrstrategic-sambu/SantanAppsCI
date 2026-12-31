/** Aturan Project Charter & presentasi (BR-401…BR-405). */

export const KEPUTUSAN_SAH = ['DIJADWALKAN', 'DISETUJUI', 'REVISI', 'DITOLAK']

export interface KriteriaCharter {
  kode: string
  nama: string
  bobot: number
}

export interface RincianPilar {
  kode: string
  nama: string
  bobot: number
  skor: number
  nilai_pilar: number
}

/**
 * nilai_pilar = bobot × skor(1–5) × 20 ; TOTAL SKOR = Σ nilai_pilar (0–100) — BR-403.
 * Mengembalikan daftar kriteria yang belum/salah diskor agar pemanggil dapat menolak.
 */
export function hitungSkorCharter(
  kriteria: KriteriaCharter[],
  skorInput: unknown,
): { rincian: RincianPilar[]; total: number; belum: string[]; salah: string[] } {
  const peta = new Map<string, number>()
  const mentah = Array.isArray(skorInput) ? (skorInput as unknown[]) : []
  for (const item of mentah) {
    const s = (item ?? {}) as { kriteria_kode?: unknown; skor?: unknown }
    const kode = String(s.kriteria_kode ?? '').toUpperCase()
    peta.set(kode, Number(s.skor))
  }

  const rincian: RincianPilar[] = []
  const belum: string[] = []
  const salah: string[] = []
  let total = 0

  for (const k of kriteria) {
    if (!peta.has(k.kode)) {
      belum.push(k.kode)
      continue
    }
    const skor = peta.get(k.kode) as number
    if (!Number.isInteger(skor) || skor < 1 || skor > 5) {
      salah.push(k.kode)
      continue
    }
    const nilaiPilar = Math.round(k.bobot * skor * 20 * 100) / 100
    total += nilaiPilar
    rincian.push({ kode: k.kode, nama: k.nama, bobot: k.bobot, skor, nilai_pilar: nilaiPilar })
  }

  return { rincian, total: Math.round(total * 100) / 100, belum, salah }
}

export interface AmbangCharter {
  high: number
  standard: number
  revised: number
}

/** Ambang status skor charter dari `pengaturan_sistem` (BR-404); default 85 / 70 / 50. */
export function ringkasAmbangCharter(baris: Array<{ kunci: string; nilai: unknown }> | null | undefined): AmbangCharter {
  const peta: Record<string, number> = {}
  for (const r of baris ?? []) peta[r.kunci] = Number(r.nilai)
  const ambil = (kunci: string, bawaan: number): number => (Number.isFinite(peta[kunci]) ? peta[kunci] : bawaan)
  return {
    high: ambil('charter.ambang_high_potential', 85),
    standard: ambil('charter.ambang_standard', 70),
    revised: ambil('charter.ambang_revised', 50),
  }
}

export type StatusSkorCharter = 'APPROVED_HIGH_POTENTIAL' | 'APPROVED_STANDARD' | 'REVISED' | 'REJECTED_DROP'

/** BR-404: > 85 High Potential · 70–85 Standard · 50–69 Revised · < 50 Rejected/Drop. */
export function statusSkorCharter(total: number, ambang: AmbangCharter): StatusSkorCharter {
  if (total > ambang.high) return 'APPROVED_HIGH_POTENTIAL'
  if (total >= ambang.standard) return 'APPROVED_STANDARD'
  if (total >= ambang.revised) return 'REVISED'
  return 'REJECTED_DROP'
}

/** Tanggal ISO YYYY-MM-DD yang valid. */
export function tanggalIsoValid(nilai: unknown): string | null {
  const s = String(nilai ?? '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const d = new Date(`${s}T00:00:00Z`)
  if (Number.isNaN(d.getTime())) return null
  return d.toISOString().slice(0, 10) === s ? s : null
}
