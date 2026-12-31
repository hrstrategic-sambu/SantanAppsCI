import { kueriString, panggilApi } from '@/app/api/klien'

export interface BarisKaryawan {
  id_karyawan: string
  nama: string
  unit_usaha: string
  divisi: string
  departemen: string
  bagian: string | null
  jabatan: string | null
  role: string | null
  groupings: string | null
  status_karyawan: string
  peran_ci: string | null
  peran_ci_override: boolean
  aktif: boolean
}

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
  return panggilApi<HasilDaftarKaryawan>(`/api/master/karyawan${kueriString({ ...p })}`)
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
  audit: string
}

export function unggahMaster(namaBerkas: string, isiBase64: string, catatan?: string) {
  return panggilApi<HasilUnggah>('/api/master/karyawan/unggah', {
    method: 'POST',
    body: JSON.stringify({ nama_berkas: namaBerkas, isi_base64: isiBase64, catatan }),
  })
}
