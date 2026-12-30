/**
 * DATA DUMMY dashboard (Fase Demo) — hanya untuk tata letak & infografis.
 * Angka final akan berasal dari `GET /api/rekap` & `GET /api/dashboard` (FR-108, FR-801).
 * Siklus 1 Jan–30 Nov (D-09); warna seri = 8 aspek QCDSMPEI (tanpa ungu/pink).
 */

export const LABEL_DUMMY = 'DATA DUMMY — belum tersambung ke /api'

export const BULAN_SIKLUS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov'] as const

export interface SeriBulanan {
  bulan: string
  masuk: number
  dinilai: number
  rekomendasi: number
}

export const IDE_PER_BULAN: SeriBulanan[] = [
  { bulan: 'Jan', masuk: 18, dinilai: 12, rekomendasi: 5 },
  { bulan: 'Feb', masuk: 22, dinilai: 18, rekomendasi: 8 },
  { bulan: 'Mar', masuk: 19, dinilai: 16, rekomendasi: 7 },
  { bulan: 'Apr', masuk: 27, dinilai: 21, rekomendasi: 10 },
  { bulan: 'Mei', masuk: 31, dinilai: 26, rekomendasi: 12 },
  { bulan: 'Jun', masuk: 24, dinilai: 22, rekomendasi: 9 },
  { bulan: 'Jul', masuk: 20, dinilai: 18, rekomendasi: 8 },
  { bulan: 'Agu', masuk: 26, dinilai: 23, rekomendasi: 11 },
  { bulan: 'Sep', masuk: 23, dinilai: 21, rekomendasi: 9 },
  { bulan: 'Okt', masuk: 17, dinilai: 15, rekomendasi: 6 },
  { bulan: 'Nov', masuk: 14, dinilai: 9, rekomendasi: 3 },
]

export interface IrisanStatus {
  nama: string
  nilai: number
  warna: string
}

export const STATUS_PROYEK: IrisanStatus[] = [
  { nama: 'Dijalankan', nilai: 26, warna: '#2F5597' },
  { nama: 'Selesai', nilai: 19, warna: '#248277' },
  { nama: 'Menunggu Penilaian Akhir', nilai: 8, warna: '#EA9942' },
  { nama: 'Terlambat > 6 bulan', nilai: 5, warna: '#B84A4A' },
  { nama: 'Dibatalkan', nilai: 4, warna: '#475569' },
]

export interface SavingUnit {
  unit: string
  verifikasi: number
  target: number
}

/** Saving terverifikasi vs target per unit (Rp miliar). Hanya status TERVERIFIKASI (BR-507). */
export const SAVING_UNIT: SavingUnit[] = [
  { unit: 'PSJ', verifikasi: 1.24, target: 1.5 },
  { unit: 'PSG', verifikasi: 0.86, target: 1.0 },
  { unit: 'PSKE', verifikasi: 0.42, target: 0.6 },
  { unit: 'RSUP IND', verifikasi: 2.15, target: 2.5 },
  { unit: 'RSUP PKB', verifikasi: 1.62, target: 2.0 },
  { unit: 'RSTM', verifikasi: 0.74, target: 0.9 },
  { unit: 'GHS', verifikasi: 0.58, target: 0.8 },
  { unit: 'RSUP ASD', verifikasi: 0.31, target: 0.5 },
]

export interface TingkatAging {
  label: string
  jumlah: number
  warna: string
}

/** Funnel aging antrean implementasi (BR-311, BR-406). */
export const AGING_ANTREAN: TingkatAging[] = [
  { label: '0–3 bulan', jumlah: 31, warna: '#248277' },
  { label: '3–6 bulan', jumlah: 17, warna: '#EA9942' },
  { label: '> 6 bulan', jumlah: 9, warna: '#B84A4A' },
]

export interface BarisPeringkat {
  unit: string
  ide: number
  poin: number
  partisipasi: number
}

export const PERINGKAT_UNIT: BarisPeringkat[] = [
  { unit: 'PSJ', ide: 42, poin: 1280, partisipasi: 78 },
  { unit: 'RSUP IND', ide: 38, poin: 1160, partisipasi: 71 },
  { unit: 'PSG', ide: 29, poin: 870, partisipasi: 64 },
  { unit: 'RSUP PKB', ide: 27, poin: 810, partisipasi: 59 },
  { unit: 'RSTM', ide: 21, poin: 640, partisipasi: 52 },
  { unit: 'PSKE', ide: 18, poin: 520, partisipasi: 47 },
  { unit: 'GHS', ide: 15, poin: 430, partisipasi: 41 },
  { unit: 'RSUP ASD', ide: 11, poin: 300, partisipasi: 33 },
]

export const RINGKASAN = {
  totalIde: 241,
  direkomendasikan: 98,
  proyekAktif: 62,
  proyekSelesai: 19,
  savingTerverifikasi: 7.92,
  savingTarget: 9.8,
  partisipasi: 56,
}
