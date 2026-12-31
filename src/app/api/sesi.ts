import { kueriString, panggilApi } from '@/app/api/klien'

export interface IdeRingkasSesi {
  idea_code: string
  judul: string
  kategori_project: string | null
  status: string | null
  nik?: string | null
}

export interface SesiRingkas {
  id: string
  ide_id: string
  jenis: string
  tanggal: string
  jam: string | null
  lokasi: string | null
  token: string
  status: string
  dijadwalkan_oleh: string
  dijadwalkan_pada: string
  dibuka_pada: string | null
  ditutup_pada: string | null
  ide: IdeRingkasSesi | IdeRingkasSesi[] | null
  sesi_panelis?: Array<{ count: number }> | null
}

export interface PanelisSesi {
  id: string
  sesi_id?: string
  nik: string
  nama: string
  urutan?: number | null
  hadir: boolean
  tanda_tangan_path?: string | null
}

export interface NilaiPanelis {
  id: string
  sesi_id?: string
  sesi_panelis_id: string
  kriteria_kode: string
  skor: number
  nilai: number | string
  dikirim_pada?: string
}

export interface KriteriaSesi {
  kode: string
  nama: string
  bobot: number
  urutan: number
  tahap?: string
}

export interface BeritaAcaraRingkas {
  id: string
  sesi_id?: string
  ide_id?: string
  nomor: string
  hasil: string
  path_storage?: string | null
  dibuat_oleh?: string
  dibuat_pada?: string
}

export interface SesiDetail {
  sesi: SesiRingkas & { ide: IdeRingkasSesi | null }
  panelis: PanelisSesi[]
  nilai: NilaiPanelis[]
  kriteria: KriteriaSesi[]
  kriteria_kosong: boolean
  rata: Record<string, { rata: number; jumlah: number }>
  berita_acara: BeritaAcaraRingkas | null
}

/** Ide ringkas dari embed `ide` (objek atau larik satu elemen). */
export function ideDariSesi(ide: SesiRingkas['ide']): IdeRingkasSesi | null {
  if (!ide) return null
  return Array.isArray(ide) ? (ide[0] ?? null) : ide
}

/** GET /api/sesi — daftar sesi penilaian (FR-AKH-002). */
export function daftarSesi(p: { ide?: string; jenis?: string; status?: string } = {}) {
  return panggilApi<{ baris: SesiRingkas[] }>(`/api/sesi${kueriString({ ...p })}`)
}

/** POST /api/sesi — jadwalkan sesi (token dibuat server). */
export function jadwalkanSesi(p: {
  idea_code: string
  jenis: string
  tanggal: string
  jam?: string
  lokasi?: string
  panelis?: Array<{ nik: string }>
}) {
  return panggilApi<{
    ok: true
    id: string
    idea_code: string
    jenis: string
    tanggal: string
    jam: string | null
    lokasi: string | null
    token: string
    status: string
    panelis: Array<{ nik: string; nama: string }>
    jumlah_panelis: number
  }>('/api/sesi', { method: 'POST', body: JSON.stringify(p) })
}

/** GET /api/sesi/{id} — detail sesi + panelis + skor + kriteria. */
export function ambilSesi(id: string) {
  return panggilApi<SesiDetail>(`/api/sesi/${encodeURIComponent(id)}`)
}

/** POST /api/sesi/{id}/status — TERJADWAL → DIBUKA → DITUTUP. */
export function ubahStatusSesi(id: string, ke: 'DIBUKA' | 'DITUTUP') {
  return panggilApi<{ ok: true; id: string; dari: string; ke: string; waktu: string }>(
    `/api/sesi/${encodeURIComponent(id)}/status`,
    { method: 'POST', body: JSON.stringify({ ke }) },
  )
}

/** POST /api/sesi/{id}/panelis — tambah panelis (NIK). */
export function tambahPanelis(id: string, nik: string) {
  return panggilApi<{ ok: true; id: string; nik: string; nama: string; urutan: number }>(
    `/api/sesi/${encodeURIComponent(id)}/panelis`,
    { method: 'POST', body: JSON.stringify({ nik }) },
  )
}

/** POST /api/sesi/{id}/panelis — tandai kehadiran panelis. */
export function tandaiHadir(id: string, sesiPanelisId: string, hadir: boolean) {
  return panggilApi<{ ok: true; sesi_panelis_id: string; nik: string; nama: string; hadir: boolean }>(
    `/api/sesi/${encodeURIComponent(id)}/panelis`,
    { method: 'POST', body: JSON.stringify({ sesi_panelis_id: sesiPanelisId, hadir }) },
  )
}

/** POST /api/sesi/{id}/nilai — panelis kirim skor 1–5 tiap kriteria (BR-407). */
export function kirimNilaiPanelis(
  id: string,
  p: { nik: string; pin: string; nama?: string; skor: Array<{ kriteria_kode: string; skor: number }> },
) {
  return panggilApi<{
    ok: true
    sesi_panelis_id: string
    nik: string
    nama: string
    total: number
    diganti: number
    rincian: Array<{ kriteria_kode: string; nama: string; bobot: number; skor: number; nilai: number }>
  }>(`/api/sesi/${encodeURIComponent(id)}/nilai`, { method: 'POST', body: JSON.stringify(p) })
}

export interface BeritaAcaraDetail {
  sesi: SesiRingkas & { ide: IdeRingkasSesi | null }
  panelis: PanelisSesi[]
  nilai: NilaiPanelis[]
  rata: Record<string, { rata: number; jumlah: number }>
  berita_acara: BeritaAcaraRingkas | null
}

/** GET /api/berita-acara/{sesi_id} — sesi + panelis + skor + berita acara. */
export function ambilBeritaAcara(sesiId: string) {
  return panggilApi<BeritaAcaraDetail>(`/api/berita-acara/${encodeURIComponent(sesiId)}`)
}

/** POST /api/berita-acara/{sesi_id} — buat berita acara (satu per sesi). */
export function buatBeritaAcara(sesiId: string, hasil?: string) {
  return panggilApi<{
    ok: true
    id: string
    nomor: string
    hasil: string
    path_storage: string | null
    catatan: string
  }>(`/api/berita-acara/${encodeURIComponent(sesiId)}`, {
    method: 'POST',
    body: JSON.stringify({ hasil: hasil?.trim() || undefined }),
  })
}
