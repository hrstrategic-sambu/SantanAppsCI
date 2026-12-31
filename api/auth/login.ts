import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../_lib/supabase'
import { kirimGalat, kirimJson, tolakMetode, badan, ambilIp } from '../_lib/http'
import { catatAudit } from '../_lib/audit'
import { BATAS_MAKS_JAM, buatTokenSesi, hashToken, setCookieSesi, UMUR_SESI_JAM } from '../_lib/auth'

/**
 * POST /api/auth/login — FR-AUTH-001 (Fase Demo, D-08)
 * Body: { id_karyawan, pin }  ·  pin = 4 digit terakhir NIK
 * Langkah: cari master_karyawan → cek aktif → verifikasi PIN → buat sesi 8 jam →
 *          set cookie HttpOnly `santan_sesi` → registry pengguna_aplikasi → audit AUTH/MASUK.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }

  const body = badan(req)
  const idMentah = typeof body.id_karyawan === 'string' ? body.id_karyawan.trim() : ''
  const pin = typeof body.pin === 'string' ? body.pin.trim() : ''
  if (!idMentah || !pin) {
    kirimGalat(res, 'E-VAL-001', { field: ['id_karyawan', 'pin'] })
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
    .select('id, aktif, pin_hash')
    .eq('id_karyawan', karyawan.id_karyawan)
    .maybeSingle()

  const akun = akunData as { id: string; aktif: boolean; pin_hash: string | null } | null

  if (akun && akun.aktif === false) {
    await catatAudit({ pelaku: { id_karyawan: karyawan.id_karyawan, nama: karyawan.nama }, modul: 'AUTH', entitas: 'AKUN', entitas_id: karyawan.id_karyawan, aksi: 'GAGAL_MASUK', alasan: 'E-AUTH-002: akun aplikasi nonaktif', req })
    kirimGalat(res, 'E-AUTH-002', { sebab: 'akun_nonaktif' })
    return
  }

  // Langkah 3: pin_hash terisi → bandingkan sha256(pin); kosong → 4 karakter terakhir ID Karyawan (D-08).
  const cocok = akun?.pin_hash ? akun.pin_hash === hashToken(pin) : karyawan.id_karyawan.slice(-4) === pin
  if (!cocok) {
    await catatAudit({ pelaku: { id_karyawan: karyawan.id_karyawan, nama: karyawan.nama }, modul: 'AUTH', entitas: 'SESI', entitas_id: karyawan.id_karyawan, aksi: 'GAGAL_MASUK', alasan: 'E-AUTH-003: 4 digit NIK tidak sesuai', req })
    kirimGalat(res, 'E-AUTH-003')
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

  // Langkah 6: registry akun dibuat otomatis saat login pertama berhasil (FR-AUTH-005).
  if (!akun) {
    await supabase.from('pengguna_aplikasi').insert({ id_karyawan: karyawan.id_karyawan, aktif: true })
  }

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
