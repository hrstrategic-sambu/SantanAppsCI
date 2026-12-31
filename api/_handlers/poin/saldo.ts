import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'
import { wajibSesi } from '../../_lib/auth'

const PERAN_LIHAT_ORANG_LAIN = ['KOMITE', 'ADMINISTRATOR', 'FINANCE']

/**
 * GET /api/poin/saldo[?nik=…] — FR-POIN-007 (PR-703)
 * Saldo dari view `v_saldo_poin` = Σ MASUK − Σ DISERAHKAN − Σ ditahan (DIAJUKAN/SIAP_DIAMBIL).
 * Tanpa `nik` → saldo pengguna sesi; `nik` lain hanya untuk KOMITE/ADMINISTRATOR/FINANCE.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }
  const pengguna = await wajibSesi(req, res)
  if (!pengguna) return

  const nik = (kueri(req, 'nik') ?? '').trim() || pengguna.id_karyawan
  if (nik !== pengguna.id_karyawan && !pengguna.peran.some((p) => PERAN_LIHAT_ORANG_LAIN.includes(p))) {
    kirimGalat(res, 'E-RBAC-001', { nik })
    return
  }

  const { data, error } = await db()
    .from('v_saldo_poin')
    .select('nik, nama, total_masuk, total_terpakai, total_ditahan, saldo')
    .eq('nik', nik)
    .maybeSingle()

  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }
  if (!data) {
    kirimGalat(res, 'E-VAL-001', { nik }, 'NIK tidak ditemukan pada master karyawan')
    return
  }

  kirimJson(res, 200, { saldo: data })
}
