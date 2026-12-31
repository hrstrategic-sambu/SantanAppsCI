import type { VercelRequest, VercelResponse } from '@vercel/node'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { tahunSiklusSekarang } from '../../_lib/poin'
import { hitungUsulan } from '../../_lib/poinUsulan'

/**
 * POST/GET /api/poin/tertinggal — FR-POIN-008 (hitung poin tertinggal, BR-611)
 * Membandingkan hak poin (ide/proyek memenuhi syarat) dengan isi Buku Poin → daftar usulan
 * baris MASUK. Tidak menulis apa pun; Komite memilih lalu memanggil `/api/poin/terapkan`.
 * Izin `poin.koreksi` (KOMITE).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST' && req.method !== 'GET') {
    tolakMetode(res, ['GET', 'POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'poin.koreksi')
  if (!pengguna) return

  const mentah = req.method === 'POST' ? badan(req).tahun : kueri(req, 'tahun')
  const tahun = Number(mentah ?? tahunSiklusSekarang()) || tahunSiklusSekarang()
  if (!Number.isInteger(tahun) || tahun < 2020 || tahun > 2100) {
    kirimGalat(res, 'E-VAL-001', { field: 'tahun', nilai: mentah })
    return
  }

  try {
    const hasil = await hitungUsulan(tahun)
    kirimJson(res, 200, hasil)
  } catch (e) {
    kirimGalat(res, 'E-SRV-001', { pesan: e instanceof Error ? e.message : 'gagal menghitung usulan' })
  }
}
