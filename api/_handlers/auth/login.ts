import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, tolakMetode, badan, ambilIp } from '../../_lib/http'
import { catatAudit } from '../../_lib/audit'
import {
  BATAS_MAKS_JAM,
  PASSWORD_DEFAULT,
  buatTokenSesi,
  hapusCookieGantiPassword,
  hashToken,
  setCookieGantiPassword,
  setCookieSesi,
  UMUR_SESI_JAM,
  verifikasiPassword,
} from '../../_lib/auth'

/**
 * POST /api/auth/login — Autentikasi berbasis password.
 * Body: { id_karyawan, password }
 * Jika user pertama kali login atau wajib_ganti_password = true,
 * verifikasi terhadap PASSWORD_DEFAULT ('sambugroup#1967') dan arahkan ke ganti password.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }

  const body = badan(req)
  const idMentah = typeof body.id_karyawan === 'string' ? body.id_karyawan.trim() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (!idMentah || !password) {
    kirimGalat(res, 'E-VAL-001', { field: ['id_karyawan', 'password'] })
    return
  }

  const supabase = db()

  const { data: karyawanData } = await supabase
    .from('master_karyawan')
    .select('id_karyawan, nama, unit_usaha, divisi, departemen, jabatan, aktif')
    .eq('id_karyawan', idMentah)
    .maybeSingle()

  const karyawan = karyawanData as
    | { id_karyawan: string; nama: string; unit_usaha: string; divisi: string; departemen: string; jabatan: string | null; aktif: boolean }
    | null

  if (!karyawan) {
    await catatAudit({ modul: 'AUTH', entitas: 'SESI', entitas_id: idMentah, aksi: 'GAGAL_MASUK', alasan: 'E-AUTH-001: ID Karyawan tidak ditemukan', req })
    kirimGalat(res, 'E-AUTH-001')
    return
  }

  if (karyawan.aktif === false) {
    await catatAudit({ pelaku: { id_karyawan: karyawan.id_karyawan, nama: karyawan.nama }, modul: 'AUTH', entitas: 'SESI', entitas_id: karyawan.id_karyawan, aksi: 'GAGAL_MASUK', alasan: 'E-AUTH-002: karyawan nonaktif', req })
    kirimGalat(res, 'E-AUTH-002', { sebab: 'karyawan_nonaktif' })
    return
  }

  const { data: akunData } = await supabase
    .from('pengguna_aplikasi')
    .select('id, aktif, password_hash, wajib_ganti_password, gagal_login_berturut, dikunci_hingga')
    .eq('id_karyawan', karyawan.id_karyawan)
    .maybeSingle()

  const akun = akunData as {
    id: string
    aktif: boolean
    password_hash: string | null
    wajib_ganti_password: boolean | null
    gagal_login_berturut: number | null
    dikunci_hingga: string | null
  } | null

  if (akun && akun.aktif === false) {
    await catatAudit({ pelaku: { id_karyawan: karyawan.id_karyawan, nama: karyawan.nama }, modul: 'AUTH', entitas: 'AKUN', entitas_id: karyawan.id_karyawan, aksi: 'GAGAL_MASUK', alasan: 'E-AUTH-002: akun aplikasi nonaktif', req })
    kirimGalat(res, 'E-AUTH-002', { sebab: 'akun_nonaktif' })
    return
  }

  const wajibGanti = !akun || !akun.password_hash || akun.wajib_ganti_password !== false
  const cocok = wajibGanti
    ? password === PASSWORD_DEFAULT
    : verifikasiPassword(password, akun.password_hash as string)

  if (!cocok) {
    if (akun) {
      await supabase
        .from('pengguna_aplikasi')
        .update({ gagal_login_berturut: (akun.gagal_login_berturut ?? 0) + 1 })
        .eq('id', akun.id)
    }
    await catatAudit({
      pelaku: { id_karyawan: karyawan.id_karyawan, nama: karyawan.nama },
      modul: 'AUTH',
      entitas: 'SESI',
      entitas_id: karyawan.id_karyawan,
      aksi: 'GAGAL_MASUK',
      alasan: 'E-AUTH-003: Password tidak sesuai',
      req,
    })
    kirimGalat(res, 'E-AUTH-003')
    return
  }

  // Registry akun dibuat otomatis saat login pertama berhasil (FR-AUTH-005).
  if (!akun) {
    await supabase
      .from('pengguna_aplikasi')
      .insert({ id_karyawan: karyawan.id_karyawan, aktif: true, wajib_ganti_password: true })
  } else if ((akun.gagal_login_berturut ?? 0) > 0) {
    await supabase
      .from('pengguna_aplikasi')
      .update({ gagal_login_berturut: 0, dikunci_hingga: null })
      .eq('id', akun.id)
  }

  // Jika masih memakai password default → arahkan ke alur Perbaharui Password Anda.
  if (wajibGanti) {
    setCookieGantiPassword(res, karyawan.id_karyawan)
    kirimJson(res, 200, {
      ok: true,
      wajib_ganti_password: true,
      pengguna: {
        id_karyawan: karyawan.id_karyawan,
        nama: karyawan.nama,
        unit_usaha: karyawan.unit_usaha,
        divisi: karyawan.divisi,
        departemen: karyawan.departemen,
        jabatan: karyawan.jabatan ?? null,
      },
    })
    return
  }

  const token = buatTokenSesi()
  const sekarang = Date.now()
  const kedaluwarsa = new Date(Math.min(sekarang + UMUR_SESI_JAM * 3_600_000, sekarang + BATAS_MAKS_JAM * 3_600_000))

  const { error: errSesi } = await supabase.from('sesi_pengguna').insert({
    id_karyawan: karyawan.id_karyawan,
    token_hash: hashToken(token),
    kedaluwarsa_pada: kedaluwarsa.toISOString(),
    ip: ambilIp(req),
    user_agent: (req.headers['user-agent'] as string | undefined) ?? null,
  })

  if (errSesi) {
    kirimGalat(res, 'E-SRV-001', { pesan: errSesi.message })
    return
  }

  hapusCookieGantiPassword(res)
  setCookieSesi(res, token)
  await catatAudit({
    pelaku: { id_karyawan: karyawan.id_karyawan, nama: karyawan.nama },
    modul: 'AUTH',
    entitas: 'SESI',
    entitas_id: karyawan.id_karyawan,
    aksi: 'MASUK',
    req,
  })

  kirimJson(res, 200, {
    ok: true,
    wajib_ganti_password: false,
    pengguna: {
      id_karyawan: karyawan.id_karyawan,
      nama: karyawan.nama,
      unit_usaha: karyawan.unit_usaha,
      divisi: karyawan.divisi,
      departemen: karyawan.departemen,
      jabatan: karyawan.jabatan ?? null,
    },
    kedaluwarsa_pada: kedaluwarsa.toISOString(),
  })
}
