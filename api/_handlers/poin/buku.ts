import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'
import { wajibSesi } from '../../_lib/auth'
import { tahunSiklusSekarang } from '../../_lib/poin'

const PERAN_LIHAT_ORANG_LAIN = ['KOMITE', 'ADMINISTRATOR', 'FINANCE']
const KOLOM =
  'id, tanggal, nik, nama, dept, jenis, sumber, kategori, peran, poin, keterangan, dicatat_oleh, tahap, ide_id, tahun_siklus, id_mutasi_asal'

/**
 * GET /api/poin/buku[?nik=&tahun=&tahap=&jenis=&halaman=&ukuran=] — FR-POIN-002 (PR-702)
 * Buku Poin append-only. Tanpa `nik` → milik pengguna sesi. `nik` lain hanya untuk
 * KOMITE/ADMINISTRATOR/FINANCE. Urut `tanggal` menurun; paginasi ≤ 200.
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

  const supabase = db()
  const tahun = Number(kueri(req, 'tahun') ?? tahunSiklusSekarang()) || tahunSiklusSekarang()
  const halaman = Math.max(1, Number(kueri(req, 'halaman') ?? '1') || 1)
  const ukuran = Math.min(200, Math.max(1, Number(kueri(req, 'ukuran') ?? '50') || 50))
  const mulai = (halaman - 1) * ukuran

  const dasar = supabase.from('buku_poin').select(KOLOM, { count: 'exact' })
  type Kueri = typeof dasar
  let q: Kueri = dasar

  q = q.eq('nik', nik).eq('tahun_siklus', tahun) as Kueri
  const tahap = (kueri(req, 'tahap') ?? '').toUpperCase()
  if (tahap) q = q.eq('tahap', tahap) as Kueri
  const jenis = (kueri(req, 'jenis') ?? '').toUpperCase()
  if (jenis) q = q.eq('jenis', jenis) as Kueri

  const { data, count, error } = await q.order('tanggal', { ascending: false }).range(mulai, mulai + ukuran - 1)
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  kirimJson(res, 200, { baris: data ?? [], total: count ?? 0, halaman, ukuran, tahun, nik })
}
