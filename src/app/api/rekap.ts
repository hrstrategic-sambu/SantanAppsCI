import { kueriString, panggilApi } from '@/app/api/klien'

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
  }>('/api/rekap/hitung', { method: 'POST', body: JSON.stringify({ tahun }) })
}

/** GET /api/rekap?tahun= — daftar proses rekap tahun siklus. */
export function daftarRekap(tahun?: number) {
  return panggilApi<{ tahun: number; daftar: ProsesRekap[] }>(`/api/rekap${kueriString({ tahun })}`)
}

/** GET /api/rekap?rekap_id= — proses + baris rekap (maks 5000). */
export function ambilRekap(rekapId: string) {
  return panggilApi<{ proses: ProsesRekap; baris: BarisRekap[]; jumlah_baris_ditampilkan: number }>(
    `/api/rekap${kueriString({ rekap_id: rekapId })}`,
  )
}

/** POST /api/rekap/final — finalisasi rekap (BR-712). */
export function finalkanRekap(rekapId: string) {
  return panggilApi<{ ok: true; rekap_id: string; tahun_siklus: number; status: string }>('/api/rekap/final', {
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
  return panggilApi<HasilEkspor>('/api/rekap/ekspor', { method: 'POST', body: JSON.stringify(p) })
}
