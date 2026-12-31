import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'

/**
 * PATCH /api/poin/standar/{kunci} — FR-POIN-001 / FR-POIN-006 (PR-701)
 * Body { nilai: <JSON> }. Perubahan hanya berlaku untuk perhitungan berikutnya; baris
 * `buku_poin` yang sudah tercatat tidak berubah (BR-608). Audit POIN/UBAH_STANDAR.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'PATCH') {
    tolakMetode(res, ['PATCH'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'poin.standar')
  if (!pengguna) return

  const kunci = kueri(req, 'kunci')
  if (!kunci) {
    kirimGalat(res, 'E-VAL-001', { field: 'kunci' })
    return
  }
  const body = badan(req)
  if (!('nilai' in body)) {
    kirimGalat(res, 'E-VAL-001', { field: 'nilai' })
    return
  }

  const supabase = db()
  const { data: lamaData } = await supabase
    .from('standar_poin')
    .select('kunci, nilai, keterangan')
    .eq('kunci', kunci)
    .maybeSingle()
  const lama = lamaData as { kunci: string; nilai: unknown; keterangan: string | null } | null
  if (!lama) {
    kirimGalat(res, 'E-VAL-001', { kunci }, 'Kunci standar poin tidak ditemukan')
    return
  }

  const { error } = await supabase
    .from('standar_poin')
    .update({ nilai: body.nilai as object, diperbarui_oleh: pengguna.id_karyawan })
    .eq('kunci', kunci)
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'POIN',
      entitas: 'STANDAR POIN',
      entitas_id: kunci,
      aksi: 'UBAH_STANDAR',
      nilai_sebelum: { nilai: lama.nilai },
      nilai_sesudah: { nilai: body.nilai },
      alasan: typeof body.alasan === 'string' ? body.alasan : null,
      req,
    })
  } catch {
    await supabase.from('standar_poin').update({ nilai: lama.nilai as object }).eq('kunci', kunci)
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, { ok: true, kunci, nilai: body.nilai, catatan: 'BR-608: tidak retroaktif' })
}
