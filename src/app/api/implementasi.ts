import { apiUrl, panggilApi } from '@/app/api/klien'

export interface BarisPapan {
  idea_code: string
  judul: string
  unit_usaha: string
  divisi: string
  departemen: string
  kategori_project: string | null
  status: string | null
  gagal: boolean
  antrean_sejak: string | null
  tgl_mulai: string | null
  tgl_selesai: string | null
  dikirim_pada: string
  diperbarui_pada: string
  umur_antrean_hari: number | null
  aging: string | null
}

export interface HasilPapan {
  baris: BarisPapan[]
  ringkasan: { per_status: Record<string, number>; total: number }
  catatan?: string
}

/** GET /api/implementasi — papan Kanban (FR-IMP-001). */
export function daftarImplementasi(p: { cari?: string; unit?: string; status?: string; ukuran?: number }) {
  return panggilApi<HasilPapan>(apiUrl('implementasi', 'implementasi', { ...p }))
}

export interface AnggotaTim {
  id: string
  peran_tim: string
  nik: string
  nama: string
  departemen: string | null
  ditambahkan_pada: string
}

export interface GerbangTim {
  lengkap: boolean
  alasan: string[]
  inti: number
  batasMin: number
  batasMaks: number
  jumlah: Record<string, number>
}

export interface RiwayatStatus {
  id: number
  tanggal: string
  dari: string | null
  ke: string
  catatan: string | null
  oleh_nama: string | null
  kendala: string | null
}

export interface DetailImplementasi {
  ide: BarisPapan & { scope_area?: string | null; umur_antrean: { hari: number | null; label: string | null } }
  target: Array<{ aspek: string; target: string }>
  tim: AnggotaTim[]
  gerbang_tim: GerbangTim
  persetujuan_panelis: { diperlukan: boolean; keputusan_terakhir: string | null; disetujui: boolean }
  riwayat: RiwayatStatus[]
  penilaian: { hasil_tahap_1: string; nilai: number | null; status_rekomendasi: string; reviewer_nama: string; tanggal_dinilai: string } | null
  charter: { id: string; versi: number; target_selesai: string } | null
  presentasi: Array<{ presentasi_ke: number; keputusan: string | null }>
  lessons_learned: {
    penyebab: string
    uraian_kejadian: string
    pelajaran: string
    rekomendasi: string
    link_dokumen: string | null
    dicatat_pada: string
  } | null
}

/** GET /api/implementasi/{idea_code} — detail proyek. */
export function detailImplementasi(ideaCode: string) {
  return panggilApi<DetailImplementasi>(apiUrl('implementasi', 'detail', { idea_code: ideaCode }))
}

/** POST /api/implementasi/{idea_code}/tim — tambah/hapus anggota tim (BR-316). */
export function ubahTim(ideaCode: string, payload: { aksi: 'TAMBAH' | 'HAPUS'; peran_tim: string; nik: string }) {
  return panggilApi<{ ok: true; aksi: string; gerbang_tim: GerbangTim }>(
    apiUrl('implementasi', 'tim', { idea_code: ideaCode }),
    { method: 'POST', body: JSON.stringify(payload) },
  )
}

export interface PayloadTransisi {
  ke: string
  catatan: string
  kendala?: string
  lesson_learned?: {
    penyebab: string
    uraian_kejadian: string
    pelajaran: string
    rekomendasi: string
    link_dokumen?: string
  }
}

/** POST /api/implementasi/{idea_code}/status — transisi status (FR-IMP-002/003). */
export function ubahStatus(ideaCode: string, payload: PayloadTransisi) {
  return panggilApi<{ ok: true; idea_code: string; dari: string | null; ke: string; gagal: boolean; gerbang_tim: GerbangTim }>(
    apiUrl('implementasi', 'status', { idea_code: ideaCode }),
    { method: 'POST', body: JSON.stringify(payload) },
  )
}
