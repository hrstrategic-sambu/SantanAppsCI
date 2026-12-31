import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { badan, kirimGalat, kirimJson, tolakMetode } from '../../_lib/http'
import { catatAudit } from '../../_lib/audit'
import {
  PASSWORD_DEFAULT,
  bacaCookieGantiPassword,
  hapusCookieGantiPassword,
  hashPassword,
  validasiAturanPassword,
  wajibSesi,
} from '../../_lib/auth'

/**
 * POST /api/auth/ganti-password
 * Body: { password_baru, konfirmasi_password }
 * Mengizinkan penggantian password melalui cookie sementara `santan_ganti_pw`
 * (saat login pertama dengan password default) atau sesi aktif.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }

  let idKaryawan = bacaCookieGantiPassword(req)
  let namaPelaku: string | undefined

  if (!idKaryawan) {
    const sesi = await wajibSesi(req, res)
    if (!sesi) return
    idKaryawan = sesi.id_karyawan
    namaPelaku = sesi.nama
  }

  const body = badan(req)
  const passwordBaru = typeof body.password_baru === 'string' ? body.password_baru : ''
  const konfirmasi = typeof body.konfirmasi_password === 'string' ? body.konfirmasi_password : ''

  if (!passwordBaru || !konfirmasi) {
    kirimGalat(res, 'E-VAL-001', { field: ['password_baru', 'konfirmasi_password'] })
    return
  }
  if (passwordBaru !== konfirmasi) {
    kirimGalat(res, 'E-VAL-001', { pesan: 'Konfirmasi password baru tidak sama.' })
    return
  }
  if (passwordBaru === PASSWORD_DEFAULT) {
    kirimGalat(res, 'E-VAL-001', { pesan: 'Password baru tidak boleh sama dengan password default.' })
    return
  }

  const aturan = validasiAturanPassword(passwordBaru)
  if (!aturan.valid) {
    kirimGalat(res, 'E-VAL-001', {
      pesan: 'Password harus minimal 8 karakter dan mengandung huruf, angka, serta simbol.',
    })
    return
  }

  const supabase = db()
  const { error } = await supabase
    .from('pengguna_aplikasi')
    .update({
      password_hash: hashPassword(passwordBaru),
      wajib_ganti_password: false,
      password_diubah_pada: new Date().toISOString(),
      gagal_login_berturut: 0,
      dikunci_hingga: null,
    })
    .eq('id_karyawan', idKaryawan)

  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  hapusCookieGantiPassword(res)
  await catatAudit({
    pelaku: { id_karyawan: idKaryawan, nama: namaPelaku ?? idKaryawan },
    modul: 'AUTH',
    entitas: 'AKUN',
    entitas_id: idKaryawan,
    aksi: 'GANTI_PASSWORD',
    req,
  })

  kirimJson(res, 200, { ok: true })
}
