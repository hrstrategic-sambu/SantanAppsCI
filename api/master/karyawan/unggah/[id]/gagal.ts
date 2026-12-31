import type { VercelRequest, VercelResponse } from '@vercel/node'
import * as XLSX from 'xlsx'
import { db } from '../../../../_lib/supabase'
import { kirimGalat, kueri, tolakMetode } from '../../../../_lib/http'
import { wajibIzin } from '../../../../_lib/auth'

/**
 * GET /api/master/karyawan/unggah/{id}/gagal — FR-MK-003 (PR-201)
 * Mengunduh baris gagal satu unggahan sebagai CSV (nomor baris, alasan, isi baris asli).
 * Izin: `master_karyawan.baca` (ADMINISTRATOR).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'master_karyawan.baca')
  if (!pengguna) return

  const id = kueri(req, 'id')
  if (!id) {
    kirimGalat(res, 'E-VAL-001', { field: 'id' })
    return
  }

  const { data, error } = await db()
    .from('master_karyawan_unggah_gagal')
    .select('nomor_baris, alasan, data')
    .eq('unggah_id', id)
    .order('nomor_baris', { ascending: true })

  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  const baris = (data ?? []) as Array<{ nomor_baris: number; alasan: string; data: Record<string, unknown> | null }>
  const kolom = Array.from(new Set(baris.flatMap((b) => Object.keys(b.data ?? {}))))
  const aoa: Array<Array<string | number>> = [
    ['Nomor Baris', 'Alasan', ...kolom],
    ...baris.map((b) => [
      b.nomor_baris,
      b.alasan,
      ...kolom.map((k) => String((b.data ?? {})[k] ?? '')),
    ]),
  ]

  const csv = XLSX.utils.sheet_to_csv(XLSX.utils.aoa_to_sheet(aoa))
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Disposition', `attachment; filename="gagal-unggah-${id}.csv"`)
  res.status(200).send(csv)
}
