import { randomBytes } from 'node:crypto'

/** Aturan sesi penilaian panelis & penilaian akhir (BR-406…BR-410, FR-AKH-001…004). */

export const JENIS_SESI = ['PRESENTASI_CHARTER', 'PENILAIAN_AKHIR'] as const
export type JenisSesi = (typeof JENIS_SESI)[number]

export const STATUS_SESI = ['TERJADWAL', 'DIBUKA', 'DITUTUP'] as const
export type StatusSesi = (typeof STATUS_SESI)[number]

/** Transisi status sesi (mirror constraint `sesi_penilaian_status_cek`). */
export const TRANSISI_SESI: Record<string, string[]> = {
  TERJADWAL: ['DIBUKA'],
  DIBUKA: ['DITUTUP'],
  DITUTUP: [],
}

/** Token sesi acak ≥ 128 bit (base64url 24 karakter, memenuhi check 8–128). */
export function buatTokenSesi(): string {
  return randomBytes(18).toString('base64url')
}

/** Jam `HH:MM` (boleh `HH:MM:SS`) atau null bila tidak diisi. */
export function jamValid(nilai: unknown): { sah: boolean; jam: string | null } {
  if (nilai === undefined || nilai === null || String(nilai).trim() === '') return { sah: true, jam: null }
  const s = String(nilai).trim()
  if (!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(s)) return { sah: false, jam: null }
  return { sah: true, jam: s.length === 5 ? `${s}:00` : s }
}

/** Kelompok kriteria penilaian akhir sesuai KATEGORI PROJECT ide (BR-406). */
export function kelompokUntukKategori(kategori: string | null): 'SS' | 'QCC_QCP' {
  return kategori === 'SS' ? 'SS' : 'QCC_QCP'
}

/**
 * Panelis memverifikasi nama + 4 digit terakhir NIK (FR-AKH-002).
 * `nama` opsional: bila diisi harus cocok dengan nama panelis terdaftar (tanpa peduli huruf besar/kecil).
 */
export function verifikasiPanelis(
  panelis: { nik: string; nama: string },
  pin: unknown,
  nama?: unknown,
): { ok: boolean; alasan: 'PIN' | 'NAMA' | null } {
  const p = String(pin ?? '').trim()
  if (p.length !== 4 || panelis.nik.slice(-4) !== p) return { ok: false, alasan: 'PIN' }
  if (nama !== undefined && nama !== null && String(nama).trim() !== '') {
    if (String(nama).trim().toLowerCase() !== panelis.nama.trim().toLowerCase()) return { ok: false, alasan: 'NAMA' }
  }
  return { ok: true, alasan: null }
}

export interface SkorKriteria {
  kode: string
  nama: string
  bobot: number
}

/**
 * Skor panelis per kriteria: `nilai = bobot × skor(1–5) × 20` (BR-403 pola yang sama dengan
 * pilar charter; dipakai juga untuk item penilaian akhir — BR-406). `kriteria_kode` asing diabaikan.
 */
export function hitungNilaiPanelis(
  kriteria: SkorKriteria[],
  skorInput: unknown,
): { baris: Array<{ kriteria_kode: string; skor: number; nilai: number }>; total: number; belum: string[]; salah: string[] } {
  const peta = new Map<string, number>()
  const mentah = Array.isArray(skorInput) ? (skorInput as unknown[]) : []
  for (const item of mentah) {
    const s = (item ?? {}) as { kriteria_kode?: unknown; skor?: unknown }
    peta.set(String(s.kriteria_kode ?? '').toUpperCase(), Number(s.skor))
  }

  const baris: Array<{ kriteria_kode: string; skor: number; nilai: number }> = []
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
    const nilai = Math.round(k.bobot * skor * 20 * 100) / 100
    total += nilai
    baris.push({ kriteria_kode: k.kode, skor, nilai })
  }

  return { baris, total: Math.round(total * 100) / 100, belum, salah }
}

/** Rata-rata skor panelis per kriteria: `{ kode: { rata, jumlah } }`. */
export function rataPanelis(
  nilai: Array<{ kriteria_kode: string; nilai: number | string; sesi_panelis_id: string }>,
): Record<string, { rata: number; jumlah: number }> {
  const kumpulan = new Map<string, { total: number; jumlah: number; panelis: Set<string> }>()
  for (const n of nilai) {
    const cur = kumpulan.get(n.kriteria_kode) ?? { total: 0, jumlah: 0, panelis: new Set<string>() }
    cur.total += Number(n.nilai)
    cur.panelis.add(n.sesi_panelis_id)
    kumpulan.set(n.kriteria_kode, cur)
  }
  const hasil: Record<string, { rata: number; jumlah: number }> = {}
  for (const [kode, v] of kumpulan) {
    const jumlah = v.panelis.size
    hasil[kode] = { rata: jumlah > 0 ? Math.round((v.total / v.jumlah) * 100) / 100 : 0, jumlah }
  }
  return hasil
}
