import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { TRANSISI_SESI } from '../../_lib/sesi'

/**
 * POST /api/sesi/{id}/status — buka/tutup sesi penilaian (BR-407): `{ ke: 'DIBUKA' | 'DITUTUP' }`.
 * Hanya TERJADWAL → DIBUKA → DITUTUP (constraint `sesi_penilaian_status_cek`). Izin `sesi.kelola`.
 * Audit SESI/BUKA|TUTUP (gagal ⇒ status & waktu dipulihkan).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'sesi.kelola')
  if (!pengguna) return
  const id = (kueri(req, 'id') ?? '').trim()
  if (!id) {
    kirimGalat(res, 'E-VAL-001', { field: 'id' })
    return
  }
  const ke = String(badan(req).ke ?? '').toUpperCase()
  if (ke !== 'DIBUKA' && ke !== 'DITUTUP') {
    kirimGalat(res, 'E-VAL-001', { field: 'ke', sah: ['DIBUKA', 'DITUTUP'] })
    return
  }

  const supabase = db()
  const { data: lamaData } = await supabase
    .from('sesi_penilaian')
    .select('id, ide_id, jenis, status, dibuka_pada, ditutup_pada')
    .eq('id', id)
    .maybeSingle()
  const lama = lamaData as {
    id: string
    ide_id: string
    jenis: string
    status: string
    dibuka_pada: string | null
    ditutup_pada: string | null
  } | null
  if (!lama) {
    kirimGalat(res, 'E-VAL-001', { sesi_id: id }, 'Sesi penilaian tidak ditemukan')
    return
  }
  const diizinkan = TRANSISI_SESI[lama.status] ?? []
  if (!diizinkan.includes(ke)) {
    kirimGalat(
      res,
      'E-VAL-001',
      { field: 'ke', dari: lama.status, ke, diizinkan },
      `Transisi sesi dari ${lama.status} ke ${ke} tidak diizinkan`,
    )
    return
  }

  const sekarang = new Date().toISOString()
  const perubahan = ke === 'DIBUKA' ? { status: 'DIBUKA', dibuka_pada: sekarang } : { status: 'DITUTUP', ditutup_pada: sekarang }

  const { data: baru, error } = await supabase
    .from('sesi_penilaian')
    .update(perubahan)
    .eq('id', id)
    .eq('status', lama.status)
    .select('id')
    .maybeSingle()
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }
  if (!baru) {
    kirimGalat(res, 'E-VAL-001', { sesi_id: id }, 'Status sesi berubah bersamaan — muat ulang')
    return
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'SESI',
      entitas: 'SESI PENILAIAN',
      entitas_id: id,
      aksi: ke === 'DIBUKA' ? 'BUKA' : 'TUTUP',
      nilai_sebelum: { status: lama.status, dibuka_pada: lama.dibuka_pada, ditutup_pada: lama.ditutup_pada },
      nilai_sesudah: { status: ke, waktu: sekarang, jenis: lama.jenis },
      req,
    })
  } catch {
    await supabase
      .from('sesi_penilaian')
      .update({ status: lama.status, dibuka_pada: lama.dibuka_pada, ditutup_pada: lama.ditutup_pada })
      .eq('id', id)
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, { ok: true, id, dari: lama.status, ke, waktu: sekarang })
}
