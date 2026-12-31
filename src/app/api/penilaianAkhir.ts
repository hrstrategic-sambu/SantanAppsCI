import { apiUrl, panggilApi } from '@/app/api/klien'

export interface KriteriaAkhir {
  kode: string
  nama: string
  bobot: number
  tahap: string
  urutan: number
}

export interface ItemPenilaianAkhir {
  kriteria_kode: string
  nilai_item: number
}

export interface PenilaianAkhir {
  id: string
  sesi_id: string | null
  kelompok: string
  nilai_akhir: number
  band_poin: string
  ditetapkan_oleh: string
  ditetapkan_pada: string
  catatan: string | null
  items: ItemPenilaianAkhir[]
}

export interface SesiAkhirRingkas {
  id: string
  tanggal: string
  jam?: string | null
  lokasi?: string | null
  status: string
  token?: string
}

export interface DetailPenilaianAkhir {
  ide: {
    id: string
    idea_code: string
    judul: string
    kategori_project: string | null
    status: string | null
    nik: string
    tahun_siklus: number
  }
  kelompok: string
  kriteria: KriteriaAkhir[]
  kriteria_kosong: boolean
  penilaian: PenilaianAkhir | null
  sesi: SesiAkhirRingkas[]
  rata_panelis: Record<string, { rata: number; jumlah: number }>
}

/** GET /api/penilaian-akhir/{idea_code} — kriteria, nilai akhir, sesi, rata panelis. */
export function detailPenilaianAkhir(ideaCode: string) {
  return panggilApi<DetailPenilaianAkhir>(apiUrl('charter', 'penilaian-akhir', { idea_code: ideaCode }))
}

/** POST /api/penilaian-akhir/{idea_code} — tetapkan nilai akhir konsensus (KOMITE, BR-409). */
export function tetapkanPenilaianAkhir(
  ideaCode: string,
  p: { sesi_id?: string; items?: ItemPenilaianAkhir[]; nilai_akhir?: number; catatan?: string },
) {
  return panggilApi<{
    ok: true
    idea_code: string
    kelompok: string
    sesi_id: string | null
    nilai_akhir: number
    band_poin: string
    ambang: { tengah: number; tinggi: number }
    jumlah_item: number
  }>(apiUrl('charter', 'penilaian-akhir', { idea_code: ideaCode }), { method: 'POST', body: JSON.stringify(p) })
}

/** Label band poin (BR-408). */
export const LABEL_BAND: Record<string, string> = {
  DASAR: 'Poin dasar (< 70)',
  TENGAH: 'Poin tengah (70–84,9)',
  TERTINGGI: 'Poin tertinggi (> 84,9)',
}

export const KELAS_BAND: Record<string, string> = {
  DASAR: 'bg-[#FBECE5] text-[#8A3B22]',
  TENGAH: 'bg-[#FDF3E6] text-[#8A5A17]',
  TERTINGGI: 'bg-[#E6F4EE] text-[#1E5C3A]',
}
