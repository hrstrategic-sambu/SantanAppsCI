import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, tolakMetode } from '../../_lib/http'
import { wajibSesi } from '../../_lib/auth'

/**
 * GET /api/dashboard?action=notifikasi — notifikasi "perlu tindakan" (BR-802, PR-107) untuk pengguna sesi:
 * baris yang ditujukan ke ID karyawannya atau ke salah satu perannya. Balasan `{ belum_dibaca, baris }`
 * (20 terbaru).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }
  const pengguna = await wajibSesi(req, res)
  if (!pengguna) return

  const penerima = [`untuk_id_karyawan.eq."${pengguna.id_karyawan.replace(/"/g, '')}"`]
  if (pengguna.peran.length > 0) penerima.push(`untuk_peran.in.(${pengguna.peran.join(',')})`)
  const filter = penerima.join(',')

  const supabase = db()
  const [daftar, hitung] = await Promise.all([
    supabase
      .from('notifikasi')
      .select('id, jenis, ide_id, pesan, dibuat_pada, dibaca_pada')
      .or(filter)
      .order('dibuat_pada', { ascending: false })
      .limit(20),
    supabase.from('notifikasi').select('id', { count: 'exact', head: true }).or(filter).is('dibaca_pada', null),
  ])
  if (daftar.error || hitung.error) {
    kirimGalat(res, 'E-SRV-001', { pesan: (daftar.error ?? hitung.error)?.message })
    return
  }

  kirimJson(res, 200, { belum_dibaca: hitung.count ?? 0, baris: daftar.data ?? [] })
}
