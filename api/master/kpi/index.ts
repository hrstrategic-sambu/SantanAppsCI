import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'

/**
 * GET /api/master/kpi — PR-202 (16 KODE KPI, BR-209)
 * Mengembalikan seluruh baris `master_kpi` urut `urutan` beserta total BOBOT per PERAN.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'master_kpi.baca')
  if (!pengguna) return

  const { data, error } = await db().from('master_kpi').select('*').order('urutan', { ascending: true })
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  const baris = (data ?? []) as Array<{ peran: string; bobot: number; aktif: boolean }>
  const totalBobot: Record<string, number> = {}
  for (const k of baris) {
    if (!k.aktif) continue
    totalBobot[k.peran] = Math.round(((totalBobot[k.peran] ?? 0) + Number(k.bobot)) * 10000) / 10000
  }

  kirimJson(res, 200, { baris: data ?? [], total_bobot_per_peran: totalBobot })
}
