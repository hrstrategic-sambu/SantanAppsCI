import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'

function jenisNilai(v: unknown): string {
  if (v === null) return 'null'
  if (Array.isArray(v)) return 'array'
  return typeof v
}

/**
 * PATCH /api/pengaturan/{kunci} — PR-105
 * Body: { nilai: <JSON> }. Tipe nilai baru harus sama dengan tipe nilai tersimpan
 * (angka↔angka, teks↔teks, boolean↔boolean, larik↔larik) → galat E-SET-001.
 * Audit PENGATURAN/UBAH dengan nilai sebelum–sesudah + alasan (opsional).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'PATCH') {
    tolakMetode(res, ['PATCH'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'pengaturan.ubah')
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
  const nilaiBaru = body.nilai

  const supabase = db()
  const { data: lamaData } = await supabase
    .from('pengaturan_sistem')
    .select('kunci, nilai, keterangan')
    .eq('kunci', kunci)
    .maybeSingle()

  const lama = lamaData as { kunci: string; nilai: unknown; keterangan: string | null } | null
  if (!lama) {
    kirimGalat(res, 'E-VAL-001', { kunci }, 'Kunci parameter tidak ditemukan')
    return
  }

  const tipeLama = jenisNilai(lama.nilai)
  const tipeBaru = jenisNilai(nilaiBaru)
  const angka = ['number', 'string']
  const sesuai = tipeLama === tipeBaru || (angka.includes(tipeLama) && angka.includes(tipeBaru))
  if (!sesuai) {
    kirimGalat(res, 'E-SET-001', { kunci, tipe_tersimpan: tipeLama, tipe_dikirim: tipeBaru })
    return
  }
  if (tipeLama === 'number' && !Number.isFinite(Number(nilaiBaru))) {
    kirimGalat(res, 'E-SET-001', { kunci, tipe_tersimpan: 'number', nilai: nilaiBaru })
    return
  }

  const { error } = await supabase
    .from('pengaturan_sistem')
    .update({ nilai: nilaiBaru as object, diperbarui_oleh: pengguna.id_karyawan })
    .eq('kunci', kunci)

  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  const alasan = typeof body.alasan === 'string' ? body.alasan : null
  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'PENGATURAN',
      entitas: 'KUNCI PARAMETER',
      entitas_id: kunci,
      aksi: 'UBAH',
      nilai_sebelum: { nilai: lama.nilai },
      nilai_sesudah: { nilai: nilaiBaru },
      alasan,
      req,
    })
  } catch {
    await supabase.from('pengaturan_sistem').update({ nilai: lama.nilai as object }).eq('kunci', kunci)
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, { ok: true, kunci, nilai: nilaiBaru })
}
