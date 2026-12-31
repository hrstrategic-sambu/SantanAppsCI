import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'

/**
 * GET /api/pengaturan — PR-105 (BR-801, BR-306, BR-606, BR-706, NFR-09)
 * Daftar seluruh parameter `pengaturan_sistem`. Hanya KOMITE & ADMINISTRATOR.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'pengaturan.baca')
  if (!pengguna) return

  const { data, error } = await db()
    .from('pengaturan_sistem')
    .select('kunci, nilai, keterangan, diperbarui_pada, diperbarui_oleh')
    .order('kunci', { ascending: true })

  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  kirimJson(res, 200, { baris: data ?? [] })
}
