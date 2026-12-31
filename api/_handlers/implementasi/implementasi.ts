import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { STATUS_SAH, umurAntrean } from '../../_lib/implementasi'

const KOLOM =
  'idea_code, judul, unit_usaha, divisi, departemen, kategori_project, status, gagal, antrean_sejak, tgl_mulai, tgl_selesai, dikirim_pada, diperbarui_pada'

/**
 * GET /api/implementasi — papan Kanban (FR-IMP-001) + filter.
 * Query: status, cari, unit, ukuran (default 100, maks 300). Cakupan departemen (FR-RBAC-002):
 * selain Komite/Administrator hanya melihat departemennya.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'implementasi.baca')
  if (!pengguna) return

  const supabase = db()
  const ukuran = Math.min(300, Math.max(1, Number(kueri(req, 'ukuran') ?? '100') || 100))
  const status = kueri(req, 'status')

  const dasar = supabase.from('ide').select(KOLOM).not('status', 'is', null)
  type Kueri = typeof dasar
  let q: Kueri = dasar

  if (status) q = q.eq('status', status) as Kueri
  const unit = kueri(req, 'unit')
  if (unit) q = q.eq('unit_usaha', unit) as Kueri

  const cari = (kueri(req, 'cari') ?? '').replace(/[(),%*]/g, '').trim()
  if (cari) q = q.or(`judul.ilike.%${cari}%,idea_code.ilike.%${cari}%`) as Kueri

  if (!pengguna.cakupan.semua_departemen) {
    const daftar = pengguna.cakupan.departemen
    if (daftar.length === 0) {
      kirimJson(res, 200, { baris: [], ringkasan: { per_status: {}, total: 0 }, catatan: 'Cakupan departemen kosong (BR-104)' })
      return
    }
    q = q.in('departemen', daftar) as Kueri
  }

  const { data, error } = await q.order('antrean_sejak', { ascending: true, nullsFirst: false }).limit(ukuran)
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  const baris = (data ?? []) as Array<{ status: string | null; antrean_sejak: string | null }>
  const perStatus: Record<string, number> = {}
  for (const s of STATUS_SAH) perStatus[s] = 0

  const keluaran = baris.map((b) => {
    const aging = umurAntrean(b.antrean_sejak, b.status)
    if (b.status) perStatus[b.status] = (perStatus[b.status] ?? 0) + 1
    return { ...b, umur_antrean_hari: aging.hari, aging }
  })

  kirimJson(res, 200, { baris: keluaran, ringkasan: { per_status: perStatus, total: keluaran.length } })
}
