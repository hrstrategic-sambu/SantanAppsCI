import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'

/**
 * POST /api/rekap/final — finalisasi rekap (BR-712: hanya rekap FINAL yang boleh dikirim POJS;
 * partial unique index `rekap_proses_final_uidx` → maksimal 1 FINAL per tahun).
 * Body { rekap_id }. Izin `rekap.kelola`. Audit REKAP/FINAL.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'rekap.kelola')
  if (!pengguna) return

  const body = badan(req)
  const rekapId = typeof body.rekap_id === 'string' ? body.rekap_id.trim() : ''
  if (!rekapId) {
    kirimGalat(res, 'E-VAL-001', { field: 'rekap_id' })
    return
  }

  const supabase = db()
  const { data: lamaData } = await supabase
    .from('rekap_proses')
    .select('id, tahun_siklus, status, jumlah_baris, checksum')
    .eq('id', rekapId)
    .maybeSingle()
  const lama = lamaData as { id: string; tahun_siklus: number; status: string; jumlah_baris: number; checksum: string | null } | null
  if (!lama) {
    kirimGalat(res, 'E-VAL-001', { rekap_id: rekapId }, 'Rekap tidak ditemukan')
    return
  }
  if (lama.status === 'FINAL') {
    kirimGalat(res, 'E-VAL-001', { rekap_id: rekapId, status: lama.status }, 'Rekap sudah FINAL')
    return
  }

  const { data: finalLain } = await supabase
    .from('rekap_proses')
    .select('id')
    .eq('tahun_siklus', lama.tahun_siklus)
    .eq('status', 'FINAL')
    .maybeSingle()
  if (finalLain) {
    kirimGalat(
      res,
      'E-VAL-001',
      { rekap_final_id: (finalLain as { id: string }).id, tahun_siklus: lama.tahun_siklus },
      'Sudah ada rekap FINAL untuk tahun siklus ini',
    )
    return
  }

  const { error } = await supabase
    .from('rekap_proses')
    .update({
      status: 'FINAL',
      difinalkan_oleh: pengguna.id_karyawan,
      difinalkan_pada: new Date().toISOString(),
    })
    .eq('id', rekapId)
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'REKAP',
      entitas: 'REKAP',
      entitas_id: rekapId,
      aksi: 'FINAL',
      nilai_sebelum: { status: lama.status },
      nilai_sesudah: { status: 'FINAL', tahun_siklus: lama.tahun_siklus, jumlah_baris: lama.jumlah_baris, checksum: lama.checksum },
      req,
    })
  } catch {
    await supabase.from('rekap_proses').update({ status: 'DRAF', difinalkan_oleh: null, difinalkan_pada: null }).eq('id', rekapId)
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, { ok: true, rekap_id: rekapId, tahun_siklus: lama.tahun_siklus, status: 'FINAL' })
}
