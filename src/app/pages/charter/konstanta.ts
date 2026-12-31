/** Konstanta & perhitungan lokal layar Charter/Presentasi (cermin BR-403/BR-404; server penentu akhir). */

import type { KriteriaCharter } from '@/app/api/charter'

export const KEPUTUSAN: Array<{ kode: string; label: string }> = [
  { kode: 'DIJADWALKAN', label: 'Dijadwalkan' },
  { kode: 'DISETUJUI', label: 'Disetujui' },
  { kode: 'REVISI', label: 'Revisi' },
  { kode: 'DITOLAK', label: 'Ditolak' },
]

export const LABEL_STATUS_SKOR: Record<string, string> = {
  APPROVED_HIGH_POTENTIAL: 'APPROVED · High Potential',
  APPROVED_STANDARD: 'APPROVED · Standard',
  REVISED: 'REVISI',
  REJECTED_DROP: 'REJECTED / DROP',
}

export const KELAS_STATUS_SKOR: Record<string, string> = {
  APPROVED_HIGH_POTENTIAL: 'bg-[#E6F4EE] text-[#1E5C3A]',
  APPROVED_STANDARD: 'bg-[#E4F4F6] text-[#175A66]',
  REVISED: 'bg-[#FDF3E6] text-[#8A5A17]',
  REJECTED_DROP: 'bg-[#FBECE5] text-[#8A3B22]',
}

export const KELAS_KEPUTUSAN: Record<string, string> = {
  DIJADWALKAN: 'bg-[#EAEFF9] text-[#1E3A6E]',
  DISETUJUI: 'bg-[#E6F4EE] text-[#1E5C3A]',
  REVISI: 'bg-[#FDF3E6] text-[#8A5A17]',
  DITOLAK: 'bg-[#FBECE5] text-[#8A3B22]',
}

export const AMBANG_CHARTER = { high: 85, standard: 70, revised: 50 }

/** TOTAL SKOR = Σ bobot × skor × 20 (BR-403); null bila belum semua pilar diskor. */
export function hitungTotalLokal(kriteria: KriteriaCharter[], skor: Record<string, number | undefined>): number | null {
  if (kriteria.length === 0) return null
  let total = 0
  for (const k of kriteria) {
    const s = skor[k.kode]
    if (!s) return null
    total += Number(k.bobot) * s * 20
  }
  return Math.round(total * 100) / 100
}

/** Status skor per ambang BR-404 (server memverifikasi ulang dengan pengaturan_sistem). */
export function statusSkorLokal(total: number): string {
  if (total > AMBANG_CHARTER.high) return 'APPROVED_HIGH_POTENTIAL'
  if (total >= AMBANG_CHARTER.standard) return 'APPROVED_STANDARD'
  if (total >= AMBANG_CHARTER.revised) return 'REVISED'
  return 'REJECTED_DROP'
}
