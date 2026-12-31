import { apiUrl, panggilApi } from '@/app/api/klien'

/** Baris Master Karyawan — urutan field mengikuti format unggah 12 kolom. */
export interface BarisKaryawan {
  reg_no: string | null
  /** Kode unik karyawan sekaligus kredensial login. */
  id_karyawan: string
  nama: string
  unit_usaha: string
  divisi: string
  departemen: string
  bagian: string | null
  jabatan: string | null
  /** PERAN (peran CI). */
  peran_ci: string | null
  /** KODE (kode KPI di Master KPI). */
  kode_kpi: string | null
  /** ROLE (peran aplikasi, dipisah koma). */
  role: string | null
  peran_ci_override: boolean
  aktif: boolean
}

/** Header berkas unggah Master Karyawan (urutan baku). */
export const HEADER_UNGGAH_KARYAWAN = [
  'No',
  'REG NO',
  'ID KARYAWAN',
  'NAMA',
  'UNIT USAHA',
  'DIVISI',
  'DEPARTEMEN',
  'BAGIAN',
  'JABATAN',
  'PERAN',
  'KODE',
  'ROLE',
] as const

export interface HasilDaftarKaryawan {
  baris: BarisKaryawan[]
  total: number
  halaman: number
  ukuran: number
}

export interface ParameterKaryawan {
  cari?: string
  unit?: string
  divisi?: string
  departemen?: string
  aktif?: string
  halaman?: number
  ukuran?: number
}

export function daftarKaryawan(p: ParameterKaryawan) {
  return panggilApi<HasilDaftarKaryawan>(apiUrl('master', 'karyawan', { ...p }))
}

export interface BarisGagalUnggah {
  nomor_baris: number
  kode: string
  alasan: string
}

export interface HasilUnggah {
  unggah_id: string
  nama_berkas: string
  jumlah_baris: number
  jumlah_diterima: number
  jumlah_ditolak: number
  gagal: BarisGagalUnggah[]
  unduh_gagal: string | null
  peran_berubah?: number
  sinkron_peran?: string
  audit: string
}

export function unggahMaster(namaBerkas: string, isiBase64: string, catatan?: string) {
  return panggilApi<HasilUnggah>(apiUrl('master', 'unggah'), {
    method: 'POST',
    body: JSON.stringify({ nama_berkas: namaBerkas, isi_base64: isiBase64, catatan }),
  })
}
