import { apiUrl, panggilApi } from '@/app/api/klien'

export interface KriteriaCharter {
  kode: string
  urutan: number
  nama: string
  bobot: number | string
  aktif: boolean
}

export interface KriteriaAkhir {
  id: string
  kode: string
  kelompok: string
  tahap: string
  urutan: number
  nama: string
  bobot: number | string
  panduan?: unknown
  aktif: boolean
}

export interface DataKriteria {
  charter: KriteriaCharter[]
  akhir: { SS: KriteriaAkhir[]; QCC_QCP: KriteriaAkhir[] }
  jumlah: { SS: number; QCC_QCP: number }
  target_jumlah: { SS: number; QCC_QCP: number }
}

/** Tahap DMAIC untuk kelompok QCC_QCP (BR-406). */
export const TAHAP_DMAIC = ['DEFINE', 'MEASURE', 'ANALYZE', 'IMPROVE', 'CONTROL']

export const LABEL_KELOMPOK: Record<string, string> = {
  SS: 'SS — 9 item (4 grup)',
  QCC_QCP: 'QCC/QCP — 11 item DMAIC',
}

/** GET /api/kriteria — 5 pilar charter + item penilaian akhir per kelompok (FR-SET-004). */
export function ambilKriteria() {
  return panggilApi<DataKriteria>(apiUrl('charter', 'kriteria'))
}

export interface ItemKriteriaKirim {
  kode: string
  tahap: string
  urutan?: number
  nama: string
  bobot: number
  panduan?: unknown
  aktif?: boolean
}

/** POST /api/kriteria/akhir — ganti seluruh item satu kelompok (RPC atomik, BR-406). */
export function simpanKriteriaAkhir(kelompok: 'SS' | 'QCC_QCP', items: ItemKriteriaKirim[]) {
  return panggilApi<{ ok: true; kelompok: string; jumlah: number; total_bobot: number }>(apiUrl('charter', 'kriteria-akhir'), {
    method: 'POST',
    body: JSON.stringify({ kelompok, items }),
  })
}
