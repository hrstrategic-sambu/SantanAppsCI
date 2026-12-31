import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'

const KOLOM =
  'id, ide_id, status, nomor_sop, tanpa_saving, biaya_implementasi, biaya_rutin_tahun1, gross_klaim, net_klaim, gross_terverifikasi, net_terverifikasi, jenis_saving, dikirim_oleh, dikirim_pada, diverifikasi_oleh, diverifikasi_pada, catatan_verifikasi, ide(idea_code, judul, kategori_project, status)'

/**
 * GET /api/verifikasi[?status=&ukuran=] — antrean verifikasi saving (FR-HSL-003, BR-505):
 * laporan berstatus DIKIRIM / KOREKSI / TERVERIFIKASI (default) beserta ide ringkas.
 * Izin `saving.verifikasi` (KOMITE / FINANCE).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'saving.verifikasi')
  if (!pengguna) return

  const status = (kueri(req, 'status') ?? '').trim().toUpperCase()
  const ukuran = Math.min(Math.max(Number(kueri(req, 'ukuran') ?? 50) || 50, 1), 200)

  let q = db()
    .from('laporan_hasil')
    .select(KOLOM)
    .order('dikirim_pada', { ascending: false, nullsFirst: false })
    .limit(ukuran)
  if (status) q = q.eq('status', status)
  else q = q.in('status', ['DIKIRIM', 'KOREKSI', 'TERVERIFIKASI'])

  const { data, error } = await q
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }
  kirimJson(res, 200, { baris: data ?? [] })
}
