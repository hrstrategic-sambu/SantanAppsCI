import { apiUrl, panggilApi } from '@/app/api/klien'

export interface PenilaianRingkas {
  nilai: number | null
  status_rekomendasi: string
  hasil_tahap_1: string
  tanggal_dinilai: string
  reviewer_nama: string
}

export interface BarisAntreanNilai {
  idea_code: string
  judul: string
  nik: string
  nama_pengusul: string
  unit_usaha: string
  divisi: string
  departemen: string
  unit_usaha_karyawan: string
  divisi_karyawan: string
  departemen_karyawan: string
  jabatan: string | null
  role: string | null
  peran_ci: string | null
  tahun_siklus: number
  kategori_project: string | null
  status: string | null
  gagal: boolean
  dikirim_pada: string
  diperbarui_pada: string
  ide_penilaian: PenilaianRingkas | null
  sudah_dinilai: boolean
}

export function antreanNilai(p: { cari?: string; unit?: string; status?: string; ukuran?: number }) {
  return panggilApi<{ baris: BarisAntreanNilai[]; total: number; ukuran: number; catatan?: string }>(
    apiUrl('ide', 'antrean-nilai', { ...p }),
  )
}

export interface KriteriaGugur {
  kode: string
  nama: string
  urutan: number
}

export interface KriteriaSkor {
  kode: string
  nama: string
  bobot: number
  urutan: number
}

export interface IdeRincian {
  idea_code: string
  judul: string
  scope_area: string | null
  deskripsi_kondisi: string
  dampak_masalah: string
  penyebab_akar_masalah: string
  usulan_perbaikan: string
  perkiraan_biaya: number | null
  nik: string
  nama_pengusul: string
  unit_usaha: string
  divisi: string
  departemen: string
  tahun_siklus: number
  kategori_project: string | null
  status: string | null
  dikirim_pada: string
}

export interface PenilaianLama {
  hasil_tahap_1: string
  skor_problem_definition: number | null
  skor_impact_scope: number | null
  skor_roi: number | null
  nilai: number | null
  status_rekomendasi: string
  catatan_problem_definition: string | null
  catatan_impact_scope: string | null
  catatan_roi: string | null
  reviewer_nama: string
  tanggal_dinilai: string
}

export interface RincianNilai {
  ide: IdeRincian
  target: Array<{ aspek: string; target: string }>
  kriteria_gugur: KriteriaGugur[]
  kriteria_skor: KriteriaSkor[]
  penilaian: PenilaianLama | null
  gate: Array<{ kriteria_kode: string; jawaban: boolean; catatan: string | null }>
  dokumentasi?: string[]
}

export function rincianNilai(ideaCode: string) {
  return panggilApi<RincianNilai>(apiUrl('ide', 'rincian', { idea_code: ideaCode }))
}

export interface PayloadNilai {
  gate: Array<{ kriteria_kode: string; jawaban: boolean; catatan?: string }>
  skor?: {
    problem_definition: number
    impact_scope: number
    roi: number
    catatan_problem_definition?: string
    catatan_impact_scope?: string
    catatan_roi?: string
  }
  kategori_project?: string
}

export interface HasilNilai {
  ok: true
  idea_code: string
  hasil_tahap_1: string
  skor: { problem_definition: number | null; impact_scope: number | null; roi: number | null }
  nilai: number | null
  status_rekomendasi: string
  kategori_project: string | null
  status_tindak_lanjut: string | null
}

export function nilaiIde(ideaCode: string, payload: PayloadNilai) {
  return panggilApi<HasilNilai>(apiUrl('ide', 'nilai', { idea_code: ideaCode }), {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
