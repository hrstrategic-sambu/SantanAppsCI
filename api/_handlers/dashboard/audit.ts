import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'

const KOLOM =
  'id, waktu, pelaku_id_karyawan, pelaku_nama, pelaku_peran, modul, entitas, entitas_id, aksi, nilai_sebelum, nilai_sesudah, alasan'

/**
 * GET /api/audit — FR-AUDIT-003 (PR-104)
 * Filter: modul, aksi, entitas, entitas_id, pelaku, dari, sampai (YYYY-MM-DD), cari (teks).
 * Paginasi server-side: halaman (≥1), ukuran (1…200, default 25). Urut `waktu` menurun.
 * Hanya KOMITE & ADMINISTRATOR (403 E-RBAC-001 untuk peran lain).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'audit.baca')
  if (!pengguna) return

  const supabase = db()
  const halaman = Math.max(1, Number(kueri(req, 'halaman') ?? '1') || 1)
  const ukuran = Math.min(200, Math.max(1, Number(kueri(req, 'ukuran') ?? '25') || 25))
  const mulai = (halaman - 1) * ukuran

  const dasar = supabase.from('audit_trail').select(KOLOM, { count: 'exact' })
  type Kueri = typeof dasar
  let q: Kueri = dasar

  const eq = (nama: string, nilai?: string) => {
    if (nilai) q = q.eq(nama, nilai) as Kueri
  }
  eq('modul', kueri(req, 'modul'))
  eq('aksi', kueri(req, 'aksi'))
  eq('entitas', kueri(req, 'entitas'))
  eq('entitas_id', kueri(req, 'entitas_id'))
  eq('pelaku_id_karyawan', kueri(req, 'pelaku'))

  const dari = kueri(req, 'dari')
  if (dari) q = q.gte('waktu', `${dari}T00:00:00.000Z`) as Kueri
  const sampai = kueri(req, 'sampai')
  if (sampai) q = q.lte('waktu', `${sampai}T23:59:59.999Z`) as Kueri

  const cari = (kueri(req, 'cari') ?? '').replace(/[(),%*]/g, '').trim()
  if (cari) {
    q = q.or(
      `entitas.ilike.%${cari}%,pelaku_nama.ilike.%${cari}%,aksi.ilike.%${cari}%,modul.ilike.%${cari}%,entitas_id.ilike.%${cari}%`,
    ) as Kueri
  }

  const { data, count, error } = await q.order('waktu', { ascending: false }).range(mulai, mulai + ukuran - 1)
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  kirimJson(res, 200, { baris: data ?? [], total: count ?? 0, halaman, ukuran })
}
