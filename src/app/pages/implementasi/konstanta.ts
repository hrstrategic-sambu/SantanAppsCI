/** Label, warna, dan aturan tampilan papan Implementasi (BR-311…BR-319). */

export const URUTAN_STATUS = ['ANTRIAN', 'PERSIAPAN_PERSETUJUAN', 'DIJALANKAN', 'SELESAI', 'DITUNDA', 'DITUTUP']

export const LABEL_STATUS: Record<string, string> = {
  ANTRIAN: 'ANTRIAN',
  PERSIAPAN_PERSETUJUAN: 'PERSIAPAN & PERSETUJUAN',
  DIJALANKAN: 'DIJALANKAN',
  SELESAI: 'SELESAI',
  DITUNDA: 'DITUNDA',
  DITUTUP: 'DITUTUP',
}

export const WARNA_KOLOM: Record<string, string> = {
  ANTRIAN: '#C07A28',
  PERSIAPAN_PERSETUJUAN: '#2F5597',
  DIJALANKAN: '#2378A6',
  SELESAI: '#2E8555',
  DITUNDA: '#EA9942',
  DITUTUP: '#475569',
}

/** Transisi sah per status (cermin FR-IMP-002; server tetap penentu akhir). */
export const TRANSISI: Record<string, string[]> = {
  ANTRIAN: ['PERSIAPAN_PERSETUJUAN', 'DITUNDA', 'DITUTUP'],
  PERSIAPAN_PERSETUJUAN: ['DIJALANKAN', 'DITUNDA', 'DITUTUP'],
  DIJALANKAN: ['SELESAI', 'DITUNDA', 'DITUTUP'],
  DITUNDA: ['ANTRIAN', 'PERSIAPAN_PERSETUJUAN', 'DIJALANKAN', 'DITUTUP'],
  SELESAI: [],
  DITUTUP: [],
}

export const KENDALA: Array<{ kode: string; label: string }> = [
  { kode: 'ANGGARAN', label: 'Anggaran' },
  { kode: 'MATERIAL_SPAREPART', label: 'Material / sparepart' },
  { kode: 'ORANG_SDM', label: 'Orang / SDM' },
  { kode: 'BUTUH_DEPT_LAIN', label: 'Butuh dept lain' },
  { kode: 'LAINNYA', label: 'Lainnya' },
]

export const PENYEBAB: Array<{ kode: string; label: string }> = [
  { kode: 'TEKNIS_TIDAK_MEMUNGKINKAN', label: 'Teknis tidak memungkinkan' },
  { kode: 'BIAYA_ANGGARAN', label: 'Biaya / anggaran' },
  { kode: 'SDM_WAKTU', label: 'SDM / waktu' },
  { kode: 'PRIORITAS_BERUBAH', label: 'Prioritas berubah' },
  { kode: 'DITOLAK_PANELIS_PIMPINAN', label: 'Ditolak panelis / pimpinan' },
  { kode: 'LAINNYA', label: 'Lainnya' },
]

export const PERAN_TIM: Array<{ kode: string; label: string; maks: number }> = [
  { kode: 'CI_SPONSOR', label: 'CI Sponsor', maks: 1 },
  { kode: 'CI_ADVOCATE', label: 'CI Advocate', maks: 1 },
  { kode: 'KETUA', label: 'Ketua', maks: 1 },
  { kode: 'ANGGOTA', label: 'Anggota', maks: 20 },
  { kode: 'AHLI_PENDUKUNG', label: 'Ahli Pendukung', maks: 10 },
]

export function labelPeranTim(kode: string): string {
  return PERAN_TIM.find((p) => p.kode === kode)?.label ?? kode
}

export const KELAS_AGING: Record<string, string> = {
  normal: 'bg-[#E6F4EE] text-[#1E5C3A]',
  perlu_dibahas: 'bg-[#FDF3E6] text-[#8A5A17]',
  wajib_diputuskan: 'bg-[#FBECE5] text-[#8A3B22]',
}

export const LABEL_AGING: Record<string, string> = {
  normal: 'Normal',
  perlu_dibahas: 'Perlu dibahas (> 3 bln)',
  wajib_diputuskan: 'Wajib diputuskan (> 6 bln)',
}

export function tanggalPendek(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}
