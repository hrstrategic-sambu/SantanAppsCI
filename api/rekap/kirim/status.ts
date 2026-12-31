import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'

const STATUS_SAH = ['TERKIRIM', 'DIVERIFIKASI', 'REVISI', 'DITOLAK']

interface BatchStatus {
  id: string
  tahun_siklus: number
  unit_usaha: string
  versi: number
  status: string
  dikirim_oleh: string | null
  dikirim_pada: string | null
  status_diperbarui_oleh: string | null
  status_diperbarui_pada: string | null
  catatan: string | null
}

/**
 * POST /api/rekap/kirim/status — BR-713 (PR-803): catat hasil verifikasi POJS / perubahan status
 * batch kirim. Body `{ batch_id, status: 'TERKIRIM' | 'DIVERIFIKASI' | 'REVISI' | 'DITOLAK', catatan? }`.
 * Batch wajib sudah pernah dikirim (`dikirim_oleh/pada` terisi — constraint `kirim_pojs_batch_kirim_cek`);
 * `status_diperbarui_oleh/pada` selalu diisi (constraint `kirim_pojs_batch_status_cek`).
 * Perbaikan data dilakukan di SANTAN lalu kirim ulang (`POST /api/rekap/kirim`) — bukan edit POJS.
 * Izin `rekap.kelola`. Audit `KIRIM_POJS/STATUS` (gagal ⇒ status lama dipulihkan).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'rekap.kelola')
  if (!pengguna) return
  const body = badan(req)
  const batchId = typeof body.batch_id === 'string' ? body.batch_id.trim() : ''
  if (!batchId) {
    kirimGalat(res, 'E-VAL-001', { field: 'batch_id' })
    return
  }
  const status = String(body.status ?? '').trim().toUpperCase()
  if (!STATUS_SAH.includes(status)) {
    kirimGalat(res, 'E-VAL-001', { field: 'status', sah: STATUS_SAH })
    return
  }

  const supabase = db()
  const { data: lamaData } = await supabase
    .from('kirim_pojs_batch')
    .select('id, tahun_siklus, unit_usaha, versi, status, dikirim_oleh, dikirim_pada, status_diperbarui_oleh, status_diperbarui_pada, catatan')
    .eq('id', batchId)
    .maybeSingle()
  const lama = lamaData as BatchStatus | null
  if (!lama) {
    kirimGalat(res, 'E-VAL-001', { batch_id: batchId }, 'Batch kirim POJS tidak ditemukan')
    return
  }
  if (!lama.dikirim_oleh || !lama.dikirim_pada) {
    kirimGalat(
      res,
      'E-VAL-001',
      { batch_id: batchId, status: lama.status },
      'Batch belum pernah dikirim (BELUM_DIKIRIM) — kirim dulu lewat POST /api/rekap/kirim',
    )
    return
  }

  const catatanDiminta = typeof body.catatan === 'string' && body.catatan.trim() ? body.catatan.trim() : null
  const catatanBaru = catatanDiminta ?? lama.catatan
  const sekarang = new Date().toISOString()
  const { data: upd, error } = await supabase
    .from('kirim_pojs_batch')
    .update({ status, status_diperbarui_oleh: pengguna.id_karyawan, status_diperbarui_pada: sekarang, catatan: catatanBaru })
    .eq('id', batchId)
    .select('id')
    .maybeSingle()
  if (error || !upd) {
    kirimGalat(res, 'E-SRV-001', { pesan: error?.message ?? 'gagal memperbarui status kirim' })
    return
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'KIRIM_POJS',
      entitas: 'BATCH KIRIM',
      entitas_id: batchId,
      aksi: 'STATUS',
      nilai_sebelum: {
        status: lama.status,
        status_diperbarui_oleh: lama.status_diperbarui_oleh,
        status_diperbarui_pada: lama.status_diperbarui_pada,
        catatan: lama.catatan,
      },
      nilai_sesudah: {
        status,
        unit_usaha: lama.unit_usaha,
        versi: lama.versi,
        tahun_siklus: lama.tahun_siklus,
        catatan: catatanBaru,
      },
      req,
    })
  } catch {
    await supabase
      .from('kirim_pojs_batch')
      .update({
        status: lama.status,
        status_diperbarui_oleh: lama.status_diperbarui_oleh,
        status_diperbarui_pada: lama.status_diperbarui_pada,
        catatan: lama.catatan,
      })
      .eq('id', batchId)
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, {
    ok: true,
    batch_id: batchId,
    dari: lama.status,
    ke: status,
    unit_usaha: lama.unit_usaha,
    versi: lama.versi,
    tahun_siklus: lama.tahun_siklus,
    catatan: catatanBaru,
    status_diperbarui_pada: sekarang,
  })
}
