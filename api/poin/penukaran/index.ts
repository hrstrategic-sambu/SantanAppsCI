import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'
import { wajibSesi } from '../../_lib/auth'

const PERAN_KELOLA = ['KOMITE', 'ADMINISTRATOR']
const KOLOM =
  'id, nomor, tanggal_aju, nik, nama, dept, hadiah_id, poin, status, diproses_oleh, tanggal_proses, catatan, tahun_siklus, katalog_hadiah(kode, nama)'

/**
 * GET /api/poin/penukaran[?status=&nik=&semua=] — daftar penukaran hadiah (BR-609).
 * Pengguna biasa hanya melihat miliknya; KOMITE/ADMINISTRATOR dapat melihat semua (`semua=true`).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }
  const pengguna = await wajibSesi(req, res)
  if (!pengguna) return

  const privileged = pengguna.peran.some((p) => PERAN_KELOLA.includes(p))
  const semua = (kueri(req, 'semua') ?? '') === 'true'
  const nikDiminta = (kueri(req, 'nik') ?? '').trim()

  if (semua && !privileged) {
    kirimGalat(res, 'E-RBAC-001', { parameter: 'semua' })
    return
  }
  if (nikDiminta && nikDiminta !== pengguna.id_karyawan && !privileged) {
    kirimGalat(res, 'E-RBAC-001', { nik: nikDiminta })
    return
  }

  const supabase = db()
  const halaman = Math.max(1, Number(kueri(req, 'halaman') ?? '1') || 1)
  const ukuran = Math.min(200, Math.max(1, Number(kueri(req, 'ukuran') ?? '50') || 50))
  const mulai = (halaman - 1) * ukuran

  const dasar = supabase.from('penukaran_hadiah').select(KOLOM, { count: 'exact' })
  type Kueri = typeof dasar
  let q: Kueri = dasar

  const nikTarget = semua ? nikDiminta : nikDiminta || pengguna.id_karyawan
  if (nikTarget) q = q.eq('nik', nikTarget) as Kueri

  const status = (kueri(req, 'status') ?? '').toUpperCase()
  if (status) q = q.eq('status', status) as Kueri

  const { data, count, error } = await q.order('tanggal_aju', { ascending: false }).range(mulai, mulai + ukuran - 1)
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  kirimJson(res, 200, { baris: data ?? [], total: count ?? 0, halaman, ukuran })
}
