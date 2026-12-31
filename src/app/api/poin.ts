import { kueriString, panggilApi } from '@/app/api/klien'

export interface SaldoPoin {
  nik: string
  nama: string
  total_masuk: number
  total_terpakai: number
  total_ditahan: number
  saldo: number
}

/** GET /api/poin/saldo — saldo dari v_saldo_poin (BR-609). */
export function ambilSaldo(nik?: string) {
  return panggilApi<{ saldo: SaldoPoin }>(`/api/poin/saldo${kueriString({ nik })}`)
}

export interface BarisBuku {
  id: string
  tanggal: string
  nik: string
  nama: string
  dept: string | null
  jenis: string
  sumber: string | null
  kategori: string | null
  peran: string | null
  poin: number
  keterangan: string | null
  dicatat_oleh: string
  tahap: string
  tahun_siklus: number
  id_mutasi_asal: string | null
}

/** GET /api/poin/buku — buku poin append-only berfilter. */
export function daftarBuku(p: { tahun?: number; tahap?: string; jenis?: string; halaman?: number; ukuran?: number; nik?: string }) {
  return panggilApi<{ baris: BarisBuku[]; total: number; halaman: number; ukuran: number; tahun: number }>(
    `/api/poin/buku${kueriString({ ...p })}`,
  )
}

export interface Hadiah {
  id: string
  kode: string
  nama: string
  poin: number
  stok: number
  batas_per_orang_tahun: number | null
  link_foto: string | null
  keterangan: string | null
  aktif: boolean
}

export function daftarHadiah(semua = false) {
  return panggilApi<{ baris: Hadiah[] }>(
    `/api/poin/hadiah${kueriString({ semua: semua ? 'true' : undefined })}`,
  )
}

export interface HasilTukar {
  ok: true
  nomor: string
  id: string
  status: string
  poin: number
  hadiah: { kode: string; nama: string }
  saldo_sebelum: number
  saldo_setelah: number
}

/** POST /api/poin/tukar — ajukan penukaran (poin ditahan). */
export function tukarHadiah(kode: string) {
  return panggilApi<HasilTukar>('/api/poin/tukar', { method: 'POST', body: JSON.stringify({ kode }) })
}

export interface BarisPenukaran {
  id: string
  nomor: string
  tanggal_aju: string
  nik: string
  nama: string
  dept: string | null
  hadiah_id: string
  poin: number
  status: string
  diproses_oleh: string | null
  tanggal_proses: string | null
  catatan: string | null
  tahun_siklus: number
  katalog_hadiah: { kode: string; nama: string } | Array<{ kode: string; nama: string }> | null
}

export function daftarPenukaran(p: { status?: string; semua?: boolean; halaman?: number; ukuran?: number }) {
  return panggilApi<{ baris: BarisPenukaran[]; total: number; halaman: number; ukuran: number }>(
    `/api/poin/penukaran${kueriString({ status: p.status, semua: p.semua ? 'true' : undefined, halaman: p.halaman, ukuran: p.ukuran })}`,
  )
}

/** POST /api/poin/penukaran/status — SIAP_DIAMBIL | DISERAHKAN | DIBATALKAN (BR-609). */
export function ubahStatusPenukaran(p: { id: string; ke: string; catatan?: string }) {
  return panggilApi<{ ok: true; id: string; nomor: string; dari: string; ke: string }>(
    '/api/poin/penukaran/status',
    { method: 'POST', body: JSON.stringify(p) },
  )
}

/** POST /api/poin/koreksi — koreksi manual Komite (BR-601). */
export function simpanKoreksi(p: { nik: string; poin: number; alasan: string; tahap?: string }) {
  return panggilApi<{ ok: true; id_mutasi: string; poin: number; tahun_siklus: number }>(
    '/api/poin/koreksi',
    { method: 'POST', body: JSON.stringify(p) },
  )
}
