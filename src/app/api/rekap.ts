import { apiUrl, panggilApi } from '@/app/api/klien'

export interface ProsesRekap {
  id: string
  tahun_siklus: number
  status: string
  jumlah_karyawan: number
  jumlah_baris: number
  checksum: string | null
  dihitung_oleh: string
  dihitung_pada: string
  difinalkan_oleh: string | null
  difinalkan_pada: string | null
  catatan: string | null
}

export interface BarisRekap {
  id: string
  urutan: number
  nik: string
  nama_lengkap: string
  unit_usaha: string
  divisi: string
  departemen: string
  peran: string
  definisi_peran: string
  kode_kpi: string
  indikator_penilaian: string
  definisi: string
  metode_pengukuran: string
  nilai: number | null
  bobot: number
  target: number
  uom: string
  score: number
  formula_score: string
  total_nilai: number
  status_internal: string
  data_pendukung: string | null
}

/** POST /api/rekap/hitung — hitung rekap DRAF (FR-REK-003). */
export function hitungRekap(tahun?: number) {
  return panggilApi<{
    ok: true
    rekap_id: string
    tahun_siklus: number
    status: string
    jumlah_karyawan: number
    jumlah_baris: number
    checksum: string
  }>(apiUrl('rekap', 'hitung'), { method: 'POST', body: JSON.stringify({ tahun }) })
}

/** GET /api/rekap?tahun= — daftar proses rekap tahun siklus. */
export function daftarRekap(tahun?: number) {
  return panggilApi<{ tahun: number; daftar: ProsesRekap[] }>(apiUrl('rekap', 'rekap', { tahun }))
}

/** GET /api/rekap?rekap_id= — proses + baris rekap (maks 5000). */
export function ambilRekap(rekapId: string) {
  return panggilApi<{ proses: ProsesRekap; baris: BarisRekap[]; jumlah_baris_ditampilkan: number }>(
    apiUrl('rekap', 'rekap', { rekap_id: rekapId }),
  )
}

/** POST /api/rekap/final — finalisasi rekap (BR-712). */
export function finalkanRekap(rekapId: string) {
  return panggilApi<{ ok: true; rekap_id: string; tahun_siklus: number; status: string }>(apiUrl('rekap', 'final'), {
    method: 'POST',
    body: JSON.stringify({ rekap_id: rekapId }),
  })
}

export interface HasilEkspor {
  ok: true
  ekspor_id: string
  rekap_id: string
  tahun_siklus: number
  status_rekap: string
  nama_berkas: string
  header: string[]
  rows: Array<Array<string | number>>
  jumlah_baris: number
  checksum: string
}

/** POST /api/rekap/ekspor — susun 16 kolom POJS (FR-REK-004). */
export function eksporPojs(p: { rekap_id?: string; tahun?: number; filter?: { unit?: string; divisi?: string; departemen?: string } }) {
  return panggilApi<HasilEkspor>(apiUrl('rekap', 'ekspor'), { method: 'POST', body: JSON.stringify(p) })
}

export interface RekapFinalRingkas {
  id: string
  status: string
  jumlah_baris: number
  checksum: string | null
  difinalkan_pada: string | null
}

export interface BatchKirim {
  id: string
  tahun_siklus: number
  unit_usaha: string
  versi: number
  checksum: string
  status: string
  jumlah_baris: number
  percobaan: number
  dikirim_oleh: string | null
  dikirim_pada: string | null
  status_diperbarui_oleh: string | null
  status_diperbarui_pada: string | null
  catatan: string | null
}

export interface HasilKirimUnit {
  unit_usaha: string
  versi: number
  status: string
  jumlah_baris: number
  checksum: string
  baru: boolean
  dikirim: boolean
}

export const STATUS_KIRIM: Record<string, string> = {
  BELUM_DIKIRIM: 'Belum dikirim',
  TERKIRIM: 'Terkirim',
  DIVERIFIKASI: 'Diverifikasi',
  REVISI: 'Revisi',
  DITOLAK: 'Ditolak',
}

export const KELAS_STATUS_KIRIM: Record<string, string> = {
  BELUM_DIKIRIM: 'bg-[#ECEFF8] text-slate-600',
  TERKIRIM: 'bg-[#FDF3E6] text-[#8A5A17]',
  DIVERIFIKASI: 'bg-[#E6F4EE] text-[#1E5C3A]',
  REVISI: 'bg-[#EAEFF9] text-[#1E3A6E]',
  DITOLAK: 'bg-[#FBECE5] text-[#8A3B22]',
}

/** GET /api/rekap/kirim — batch kirim POJS per tahun + rekap FINAL tahun tsb. */
export function daftarKirim(tahun?: number) {
  return panggilApi<{ tahun: number; rekap_final: RekapFinalRingkas | null; baris: BatchKirim[] }>(
    apiUrl('rekap', 'kirim', { tahun }),
  )
}

/** POST /api/rekap/kirim — kirim batch per Unit Usaha (idempoten BR-712). */
export function kirimPojs(p: { rekap_id?: string; tahun?: number; unit?: string; versi?: number }) {
  return panggilApi<{
    ok: true
    rekap_id: string
    tahun_siklus: number
    unit_diproses: number
    hasil: HasilKirimUnit[]
  }>(apiUrl('rekap', 'kirim'), { method: 'POST', body: JSON.stringify(p) })
}

/** POST /api/rekap/kirim/status — catat status verifikasi POJS (BR-713). */
export function ubahStatusKirim(p: { batch_id: string; status: string; catatan?: string }) {
  return panggilApi<{
    ok: true
    batch_id: string
    dari: string
    ke: string
    unit_usaha: string
    versi: number
    tahun_siklus: number
    catatan: string | null
    status_diperbarui_pada: string
  }>(apiUrl('rekap', 'kirim-status'), { method: 'POST', body: JSON.stringify(p) })
}
