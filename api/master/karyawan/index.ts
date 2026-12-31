import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'

const KOLOM =
  'id_karyawan, nama, unit_usaha, divisi, departemen, bagian, jabatan, role, groupings, status_karyawan, peran_ci, peran_ci_override, aktif'

/**
 * GET /api/master/karyawan — FR-MK-007 (PR-201)
 * Filter: cari (nama/ID), unit, divisi, departemen, aktif (true/false), halaman, ukuran (≤200).
 * Hanya ADMINISTRATOR (FR-RBAC-001).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'master_karyawan.baca')
  if (!pengguna) return

  const supabase = db()
  const halaman = Math.max(1, Number(kueri(req, 'halaman') ?? '1') || 1)
  const ukuran = Math.min(200, Math.max(1, Number(kueri(req, 'ukuran') ?? '25') || 25))
  const mulai = (halaman - 1) * ukuran

  const dasar = supabase.from('master_karyawan').select(KOLOM, { count: 'exact' })
  type Kueri = typeof dasar
  let q: Kueri = dasar

  const unit = kueri(req, 'unit')
  if (unit) q = q.eq('unit_usaha', unit) as Kueri
  const divisi = kueri(req, 'divisi')
  if (divisi) q = q.eq('divisi', divisi) as Kueri
  const departemen = kueri(req, 'departemen')
  if (departemen) q = q.eq('departemen', departemen) as Kueri
  const aktif = kueri(req, 'aktif')
  if (aktif === 'true' || aktif === 'false') q = q.eq('aktif', aktif === 'true') as Kueri

  const cari = (kueri(req, 'cari') ?? '').replace(/[(),%*]/g, '').trim()
  if (cari) q = q.or(`nama.ilike.%${cari}%,id_karyawan.ilike.%${cari}%`) as Kueri

  const { data, count, error } = await q.order('nama', { ascending: true }).range(mulai, mulai + ukuran - 1)
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  kirimJson(res, 200, { baris: data ?? [], total: count ?? 0, halaman, ukuran })
}
