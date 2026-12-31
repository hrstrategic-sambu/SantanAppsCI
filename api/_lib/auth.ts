import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from './supabase'
import { kirimGalat } from './http'

export type Peran =
  | 'KARYAWAN'
  | 'PIC_DEPARTEMEN'
  | 'CI_ADVOCATE'
  | 'PANELIS'
  | 'KOMITE'
  | 'FINANCE'
  | 'ADMINISTRATOR'

export const NAMA_COOKIE = 'santan_sesi'
export const NAMA_COOKIE_GANTI_PW = 'santan_ganti_pw'
export const PASSWORD_DEFAULT = 'sambugroup#1967'
/** FR-AUTH-004: masa berlaku 8 jam, perpanjangan geser maksimum 12 jam sejak dibuat. */
export const UMUR_SESI_JAM = 8
export const BATAS_MAKS_JAM = 12
export const UMUR_GANTI_PW_MENIT = 15

export interface Cakupan {
  semua_departemen: boolean
  divisi: string[]
  departemen: string[]
}

export interface PenggunaSesi {
  id_karyawan: string
  nama: string
  unit_usaha: string
  divisi: string
  departemen: string
  jabatan: string | null
  peran: Peran[]
  cakupan: Cakupan
  sesi_id: string
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifikasiPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':')
  if (!salt || !keyHex) return false
  const derived = scryptSync(password, salt, 64)
  const keyBuf = Buffer.from(keyHex, 'hex')
  if (derived.length !== keyBuf.length) return false
  return timingSafeEqual(derived, keyBuf)
}

export function validasiAturanPassword(password: string): {
  minPanjang: boolean
  huruf: boolean
  angka: boolean
  simbol: boolean
  valid: boolean
} {
  const minPanjang = password.length >= 8
  const huruf = /[a-zA-Z]/.test(password)
  const angka = /[0-9]/.test(password)
  const simbol = /[^a-zA-Z0-9\s]/.test(password)
  return { minPanjang, huruf, angka, simbol, valid: minPanjang && huruf && angka && simbol }
}

export function buatTokenSesi(): string {
  return randomBytes(32).toString('base64url')
}

export function setCookieGantiPassword(res: VercelResponse, idKaryawan: string): void {
  const secure = process.env.NODE_ENV === 'production' ? 'Secure; ' : ''
  const payload = encodeURIComponent(idKaryawan)
  res.setHeader(
    'Set-Cookie',
    `${NAMA_COOKIE_GANTI_PW}=${payload}; HttpOnly; ${secure}SameSite=Lax; Path=/; Max-Age=${UMUR_GANTI_PW_MENIT * 60}`,
  )
}

export function hapusCookieGantiPassword(res: VercelResponse): void {
  res.setHeader('Set-Cookie', `${NAMA_COOKIE_GANTI_PW}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`)
}

export function bacaCookieGantiPassword(req: VercelRequest): string | null {
  const mentah = req.headers.cookie
  if (!mentah) return null
  for (const bagian of mentah.split(';')) {
    const [nama, ...sisa] = bagian.trim().split('=')
    if (nama === NAMA_COOKIE_GANTI_PW) return decodeURIComponent(sisa.join('='))
  }
  return null
}

export function setCookieSesi(res: VercelResponse, token: string): void {
  const secure = process.env.NODE_ENV === 'production' ? 'Secure; ' : ''
  res.setHeader(
    'Set-Cookie',
    `${NAMA_COOKIE}=${token}; HttpOnly; ${secure}SameSite=Lax; Path=/; Max-Age=${UMUR_SESI_JAM * 3600}`,
  )
}

export function hapusCookieSesi(res: VercelResponse): void {
  res.setHeader('Set-Cookie', `${NAMA_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`)
}

export function bacaCookie(req: VercelRequest): string | null {
  const mentah = req.headers.cookie
  if (!mentah) return null
  for (const bagian of mentah.split(';')) {
    const [nama, ...sisa] = bagian.trim().split('=')
    if (nama === NAMA_COOKIE) return decodeURIComponent(sisa.join('='))
  }
  return null
}

interface BarisSesi {
  id: string
  id_karyawan: string
  dibuat_pada: string
  kedaluwarsa_pada: string
}

/**
 * FR-AUTH-002 + FR-RBAC-002: validasi cookie sesi, perpanjang geser (maks 12 jam),
 * lalu muat profil karyawan + peran + cakupan departemen. Mengirim 401 E-AUTH-004 bila gagal.
 */
export async function wajibSesi(req: VercelRequest, res: VercelResponse): Promise<PenggunaSesi | null> {
  const token = bacaCookie(req)
  if (!token) {
    kirimGalat(res, 'E-AUTH-004')
    return null
  }

  const supabase = db()
  const { data: sesiData } = await supabase
    .from('sesi_pengguna')
    .select('id, id_karyawan, dibuat_pada, kedaluwarsa_pada, dicabut_pada')
    .eq('token_hash', hashToken(token))
    .is('dicabut_pada', null)
    .gt('kedaluwarsa_pada', new Date().toISOString())
    .maybeSingle()

  const sesi = sesiData as BarisSesi | null
  if (!sesi) {
    hapusCookieSesi(res)
    kirimGalat(res, 'E-AUTH-004')
    return null
  }

  // Perpanjangan geser (FR-AUTH-004): batas atas 12 jam sejak sesi dibuat.
  const batas = new Date(sesi.dibuat_pada).getTime() + BATAS_MAKS_JAM * 3_600_000
  const target = Math.min(Date.now() + UMUR_SESI_JAM * 3_600_000, batas)
  if (target > new Date(sesi.kedaluwarsa_pada).getTime()) {
    await supabase.from('sesi_pengguna').update({ kedaluwarsa_pada: new Date(target).toISOString() }).eq('id', sesi.id)
    setCookieSesi(res, token)
  }

  const { data: karyawan } = await supabase
    .from('master_karyawan')
    .select('id_karyawan, nama, unit_usaha, divisi, departemen, jabatan, aktif')
    .eq('id_karyawan', sesi.id_karyawan)
    .maybeSingle()

  if (!karyawan) {
    kirimGalat(res, 'E-AUTH-001')
    return null
  }
  if ((karyawan as { aktif?: boolean }).aktif === false) {
    kirimGalat(res, 'E-AUTH-002')
    return null
  }

  const { data: barisPeran } = await supabase
    .from('pengguna_peran')
    .select('peran, semua_departemen, cakupan_divisi, cakupan_departemen')
    .eq('id_karyawan', sesi.id_karyawan)
    .eq('aktif', true)

  const daftar = (barisPeran ?? []) as Array<{
    peran: Peran
    semua_departemen: boolean
    cakupan_divisi: string[] | null
    cakupan_departemen: string[] | null
  }>

  const peran = daftar.map((r) => r.peran)
  const k = karyawan as { id_karyawan: string; nama: string; unit_usaha: string; divisi: string; departemen: string; jabatan: string | null }

  return {
    id_karyawan: k.id_karyawan,
    nama: k.nama,
    unit_usaha: k.unit_usaha,
    divisi: k.divisi,
    departemen: k.departemen,
    jabatan: k.jabatan ?? null,
    peran,
    cakupan: {
      semua_departemen:
        daftar.some((r) => r.semua_departemen) || peran.includes('KOMITE') || peran.includes('ADMINISTRATOR'),
      divisi: [...new Set(daftar.flatMap((r) => r.cakupan_divisi ?? []))],
      departemen: [...new Set(daftar.flatMap((r) => r.cakupan_departemen ?? []))],
    },
    sesi_id: sesi.id,
  }
}

/** FR-RBAC-001: matriks izin aksi server. Tidak terdaftar = tolak (BR-106, default deny). */
const IZIN: Record<string, Peran[]> = {
  'audit.baca': ['KOMITE', 'ADMINISTRATOR'],
  'audit.ekspor': ['KOMITE', 'ADMINISTRATOR'],
  'master_karyawan.baca': ['ADMINISTRATOR'],
  'master_karyawan.ubah': ['ADMINISTRATOR'],
  'master_karyawan.unggah': ['ADMINISTRATOR'],
  'master_kpi.baca': ['KOMITE', 'ADMINISTRATOR', 'CI_ADVOCATE'],
  'master_kpi.ubah': ['KOMITE', 'ADMINISTRATOR'],
  'pengaturan.baca': ['KOMITE', 'ADMINISTRATOR'],
  'pengaturan.ubah': ['KOMITE', 'ADMINISTRATOR'],
  'akses.kelola': ['ADMINISTRATOR'],
  'ide.nilai': ['PIC_DEPARTEMEN', 'CI_ADVOCATE', 'KOMITE'],
  'implementasi.baca': ['PIC_DEPARTEMEN', 'CI_ADVOCATE', 'KOMITE', 'ADMINISTRATOR'],
  'implementasi.kelola': ['PIC_DEPARTEMEN', 'CI_ADVOCATE', 'KOMITE'],
  'charter.baca': ['PIC_DEPARTEMEN', 'CI_ADVOCATE', 'KOMITE', 'PANELIS', 'ADMINISTRATOR'],
  'charter.kelola': ['CI_ADVOCATE', 'KOMITE'],
  'presentasi.nilai': ['PANELIS', 'KOMITE'],
  'sesi.baca': ['PIC_DEPARTEMEN', 'CI_ADVOCATE', 'PANELIS', 'KOMITE', 'ADMINISTRATOR'],
  'sesi.kelola': ['KOMITE', 'ADMINISTRATOR'],
  'sesi.nilai': ['PANELIS', 'KOMITE'],
  'penilaian_akhir.kelola': ['KOMITE'],
  'kriteria.baca': ['KOMITE', 'ADMINISTRATOR', 'CI_ADVOCATE', 'PANELIS'],
  'kriteria.kelola': ['KOMITE', 'ADMINISTRATOR'],
  'dashboard.baca': ['KARYAWAN', 'PIC_DEPARTEMEN', 'CI_ADVOCATE', 'PANELIS', 'KOMITE', 'FINANCE', 'ADMINISTRATOR'],
  'berita_acara.kelola': ['KOMITE', 'ADMINISTRATOR'],
  'laporan.baca': ['PIC_DEPARTEMEN', 'CI_ADVOCATE', 'KOMITE', 'FINANCE', 'ADMINISTRATOR'],
  'laporan.kelola': ['PIC_DEPARTEMEN', 'CI_ADVOCATE', 'KOMITE'],
  'saving.verifikasi': ['KOMITE', 'FINANCE'],
  'poin.standar': ['KOMITE', 'ADMINISTRATOR'],
  'poin.kelola': ['KOMITE', 'ADMINISTRATOR'],
  'poin.koreksi': ['KOMITE'],
  'poin.hadiah.kelola': ['KOMITE', 'ADMINISTRATOR'],
  'rekap.kelola': ['KOMITE', 'ADMINISTRATOR'],
}

export function boleh(pengguna: PenggunaSesi, aksi: string): boolean {
  const butuh = IZIN[aksi]
  if (!butuh) return false
  return pengguna.peran.some((p) => butuh.includes(p))
}

/** FR-RBAC-003: sesi + izin; mengirim 403 E-RBAC-001 bila tidak berwenang. */
export async function wajibIzin(
  req: VercelRequest,
  res: VercelResponse,
  aksi: string,
): Promise<PenggunaSesi | null> {
  const pengguna = await wajibSesi(req, res)
  if (!pengguna) return null
  if (!boleh(pengguna, aksi)) {
    kirimGalat(res, 'E-RBAC-001', { aksi, peran: pengguna.peran })
    return null
  }
  return pengguna
}
