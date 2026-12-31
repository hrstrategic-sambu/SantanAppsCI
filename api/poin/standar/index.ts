import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'

/**
 * GET /api/poin/standar — FR-POIN-001 (PR-701)
 * Daftar parameter `standar_poin` + kuota ide berpoin dari `pengaturan_sistem`.
 * Izin `poin.standar` (KOMITE / ADMINISTRATOR).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'poin.standar')
  if (!pengguna) return

  const supabase = db()
  const [standar, kuota] = await Promise.all([
    supabase.from('standar_poin').select('kunci, nilai, keterangan, diperbarui_pada, diperbarui_oleh').order('kunci'),
    supabase.from('pengaturan_sistem').select('kunci, nilai').eq('kunci', 'poin.kuota_ide_per_orang_per_tahun').maybeSingle(),
  ])

  if (standar.error) {
    kirimGalat(res, 'E-SRV-001', { pesan: standar.error.message })
    return
  }

  kirimJson(res, 200, {
    baris: standar.data ?? [],
    kuota_ide_per_orang_per_tahun: kuota.data ? (kuota.data as { nilai: unknown }).nilai : null,
  })
}
