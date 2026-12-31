import type { VercelRequest, VercelResponse } from '@vercel/node'
import { kirimJson, tolakMetode } from '../../_lib/http'
import { wajibSesi } from '../../_lib/auth'

/**
 * GET /api/auth/sesi — FR-AUTH-002 / FR-RBAC-002
 * Profil + peran + cakupan pengguna yang sedang login (401 E-AUTH-004 bila tidak valid).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }

  const pengguna = await wajibSesi(req, res)
  if (!pengguna) return

  kirimJson(res, 200, {
    pengguna: {
      id_karyawan: pengguna.id_karyawan,
      nama: pengguna.nama,
      unit_usaha: pengguna.unit_usaha,
      divisi: pengguna.divisi,
      departemen: pengguna.departemen,
      jabatan: pengguna.jabatan,
      peran: pengguna.peran,
      cakupan: pengguna.cakupan,
    },
  })
}
