import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { badan, kirimGalat, kirimJson, tolakMetode } from '../../_lib/http'
import { catatAudit } from '../../_lib/audit'
import { wajibIzin } from '../../_lib/auth'

/**
 * POST /api/auth/reset-password — Khusus Admin / HR / Tim CI (akses.kelola)
 * Mereset password karyawan kembali ke default (wajib_ganti_password = true).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }

  const admin = await wajibIzin(req, res, 'akses.kelola')
  if (!admin) return

  const body = badan(req)
  const idKaryawan = typeof body.id_karyawan === 'string' ? body.id_karyawan.trim() : ''
  if (!idKaryawan) {
    kirimGalat(res, 'E-VAL-001', { field: ['id_karyawan'] })
    return
  }

  const supabase = db()
  const { error } = await supabase
    .from('pengguna_aplikasi')
    .update({
      password_hash: null,
      wajib_ganti_password: true,
      gagal_login_berturut: 0,
      dikunci_hingga: null,
    })
    .eq('id_karyawan', idKaryawan)

  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  await catatAudit({
    pelaku: { id_karyawan: admin.id_karyawan, nama: admin.nama },
    modul: 'AUTH',
    entitas: 'AKUN',
    entitas_id: idKaryawan,
    aksi: 'RESET_PASSWORD',
    req,
  })

  kirimJson(res, 200, { ok: true })
}
