/** Label & warna modul Poin (BR-601…BR-610). */

export const TAHAP_POIN: Array<{ kode: string; label: string }> = [
  { kode: 'IDE', label: 'IDE' },
  { kode: 'CHARTER', label: 'CHARTER' },
  { kode: 'GAGAL', label: 'GAGAL' },
  { kode: 'HASIL', label: 'HASIL' },
]

export const KELAS_TAHAP: Record<string, string> = {
  IDE: 'bg-[#EAEFF9] text-[#1E3A6E]',
  CHARTER: 'bg-[#E4F4F6] text-[#175A66]',
  GAGAL: 'bg-[#FBECE5] text-[#8A3B22]',
  HASIL: 'bg-[#E6F4EE] text-[#1E5C3A]',
}

export const JENIS_POIN: Array<{ kode: string; label: string }> = [
  { kode: 'MASUK', label: 'Masuk' },
  { kode: 'KOREKSI', label: 'Koreksi' },
]

export const STATUS_PENUKARAN: Array<{ kode: string; label: string }> = [
  { kode: 'DIAJUKAN', label: 'Diajukan (ditahan)' },
  { kode: 'SIAP_DIAMBIL', label: 'Siap diambil' },
  { kode: 'DISERAHKAN', label: 'Diserahkan (dipotong)' },
  { kode: 'DIBATALKAN', label: 'Dibatalkan (kembali)' },
]

export const KELAS_STATUS_PENUKARAN: Record<string, string> = {
  DIAJUKAN: 'bg-[#FDF3E6] text-[#8A5A17]',
  SIAP_DIAMBIL: 'bg-[#EAEFF9] text-[#1E3A6E]',
  DISERAHKAN: 'bg-[#E6F4EE] text-[#1E5C3A]',
  DIBATALKAN: 'bg-[#ECEFF8] text-slate-600',
}

export interface InfoStandar {
  judul: string
  rujukan: string
  /** Label untuk nilai berbentuk larik (poin tim per band: dasar / tengah / tertinggi). */
  nilaiLabel?: string[]
  /** Label untuk nilai berbentuk objek (poin orang per tahap / bobot peran). */
  fieldLabel?: Record<string, string>
}

/** Label 9 kunci `standar_poin` (BR-603/604/605, BR-408) — kunci tak dikenal tampil apa adanya. */
export const LABEL_STANDAR: Record<string, InfoStandar> = {
  'poin_tim.SS': {
    judul: 'Poin tim — SS',
    rujukan: 'BR-603',
    nilaiLabel: ['Dasar (< 70)', 'Tengah (70–84,9)', 'Tertinggi (> 84,9)'],
  },
  'poin_tim.QCC': {
    judul: 'Poin tim — QCC',
    rujukan: 'BR-603',
    nilaiLabel: ['Dasar (< 70)', 'Tengah (70–84,9)', 'Tertinggi (> 84,9)'],
  },
  'poin_tim.QCP': {
    judul: 'Poin tim — QCP',
    rujukan: 'BR-603',
    nilaiLabel: ['Dasar (< 70)', 'Tengah (70–84,9)', 'Tertinggi (> 84,9)'],
  },
  'poin_orang.SS': {
    judul: 'Poin orang per tahap — SS',
    rujukan: 'BR-605',
    fieldLabel: { IDE: 'IDE berpoin (≥ 65)', TOLAK: 'IDE ditolak/gugur', SETUJU: 'Charter DISETUJUI', GAGAL: 'Proyek GAGAL' },
  },
  'poin_orang.QCC': {
    judul: 'Poin orang per tahap — QCC',
    rujukan: 'BR-605',
    fieldLabel: { IDE: 'IDE berpoin (≥ 65)', TOLAK: 'IDE ditolak/gugur', SETUJU: 'Charter DISETUJUI', GAGAL: 'Proyek GAGAL' },
  },
  'poin_orang.QCP': {
    judul: 'Poin orang per tahap — QCP',
    rujukan: 'BR-605',
    fieldLabel: { IDE: 'IDE berpoin (≥ 65)', TOLAK: 'IDE ditolak/gugur', SETUJU: 'Charter DISETUJUI', GAGAL: 'Proyek GAGAL' },
  },
  bobot_peran: {
    judul: 'Bobot peran tim',
    rujukan: 'BR-604',
    fieldLabel: {
      KETUA: 'Ketua',
      ANGGOTA: 'Anggota',
      AHLI_PENDUKUNG: 'Ahli Pendukung',
      CI_SPONSOR: 'CI Sponsor',
      CI_ADVOCATE: 'CI Advocate (0 = tanpa poin)',
    },
  },
  'band_skor.ambang_tengah': { judul: 'Ambang band tengah', rujukan: 'BR-408' },
  'band_skor.ambang_tinggi': { judul: 'Ambang band tertinggi', rujukan: 'BR-408' },
}

export function labelStatusPenukaran(kode: string): string {
  return STATUS_PENUKARAN.find((s) => s.kode === kode)?.label ?? kode
}

export function tanggalPendek(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}
