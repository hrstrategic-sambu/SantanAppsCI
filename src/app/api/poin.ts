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

export interface UsulanPoin {
  kunci: string
  nik: string
  nama: string
  dept: string | null
  tahap: string
  kategori: string | null
  peran: string | null
  poin: number
  sumber: string
  keterangan: string
  ide_id: string | null
}

export interface HasilUsulan {
  tahun: number
  kuota_ide: number
  usulan: UsulanPoin[]
  per_tahap: Record<string, { jumlah: number; poin: number }>
  catatan: string[]
}

/** POST /api/poin/tertinggal — hitung usulan poin tertinggal (BR-611, tidak menulis). */
export function hitungTertinggal(tahun?: number) {
  return panggilApi<HasilUsulan>('/api/poin/tertinggal', { method: 'POST', body: JSON.stringify({ tahun }) })
}

/** POST /api/poin/terapkan — terapkan usulan terpilih sebagai baris MASUK. */
export function terapkanPoin(tahun: number, pilih: string[]) {
  return panggilApi<{ ok: true; tahun: number; diterapkan: number; total_poin: number; id_mutasi: string[] }>(
    '/api/poin/terapkan',
    { method: 'POST', body: JSON.stringify({ tahun, pilih }) },
  )
}

export interface BarisStandar {
  kunci: string
  nilai: unknown
  keterangan: string | null
  diperbarui_pada: string
  diperbarui_oleh: string | null
}

/** GET /api/poin/standar — parameter standar poin + kuota ide. */
export function ambilStandar() {
  return panggilApi<{ baris: BarisStandar[]; kuota_ide_per_orang_per_tahun: unknown }>('/api/poin/standar')
}

/** PATCH /api/pengaturan/poin.kuota_ide_per_orang_per_tahun — kuota ide berpoin (BR-606; 0 = tanpa batas). */
export function ubahKuotaIde(nilai: number) {
  return panggilApi<{ ok: true; kunci: string; nilai: unknown }>(
    `/api/pengaturan/${encodeURIComponent('poin.kuota_ide_per_orang_per_tahun')}`,
    { method: 'PATCH', body: JSON.stringify({ nilai }) },
  )
}

/** PATCH /api/poin/standar/{kunci} — ubah parameter (tidak retroaktif, BR-608). */
export function ubahStandar(kunci: string, nilai: unknown) {
  return panggilApi<{ ok: true; kunci: string; nilai: unknown }>(
    `/api/poin/standar/${encodeURIComponent(kunci)}`,
    { method: 'PATCH', body: JSON.stringify({ nilai }) },
  )
}
