import type { Peran } from '@/app/navigation/menuConfig'

/** Sesi Fase Demo (D-08): disimpan di localStorage; produksi memakai cookie HttpOnly + server. */
export interface SesiDemo {
  idKaryawan: string
  nama: string
  unit: string
  peran: Peran[]
}

const KUNCI_SESI = 'santan_sesi_v1'
const KUNCI_DEMO_PW = 'santan_demo_auth_v1'

/** Password default awal untuk login pertama kali. */
export const PASSWORD_DEFAULT = 'sambugroup#1967'

/** Peran bawaan demo agar seluruh menu terlihat sampai RBAC server (FR-RBAC) aktif. */
export const PERAN_DEMO: Peran[] = ['KARYAWAN', 'KOMITE', 'ADMINISTRATOR']

export function bacaSesi(): SesiDemo | null {
  try {
    const raw = localStorage.getItem(KUNCI_SESI)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SesiDemo>
    if (!parsed || typeof parsed.idKaryawan !== 'string' || !parsed.idKaryawan) return null
    return {
      idKaryawan: parsed.idKaryawan,
      nama: typeof parsed.nama === 'string' ? parsed.nama : parsed.idKaryawan,
      unit: typeof parsed.unit === 'string' ? parsed.unit : '',
      peran: Array.isArray(parsed.peran) ? (parsed.peran as Peran[]) : PERAN_DEMO,
    }
  } catch {
    return null
  }
}

export function simpanSesi(sesi: SesiDemo): void {
  try {
    localStorage.setItem(KUNCI_SESI, JSON.stringify(sesi))
  } catch {
    /* abaikan — penyimpanan tidak tersedia */
  }
}

export function hapusSesi(): void {
  try {
    localStorage.removeItem(KUNCI_SESI)
  } catch {
    /* abaikan */
  }
}

/** Aturan FR-AUTH-001 (demo): PIN = 4 karakter terakhir ID Karyawan. */
export function pinSesuaiDemo(idKaryawan: string, pin: string): boolean {
  const id = idKaryawan.trim()
  if (id.length < 4) return false
  return id.slice(-4) === pin.trim()
}

/** Validasi kombinasi password baru sesuai aturan keamanan. */
export function cekAturanPassword(password: string): {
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

function bacaDemoPasswordMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(KUNCI_DEMO_PW)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {}
  } catch {
    return {}
  }
}

export function simpanPasswordDemo(idKaryawan: string, passwordBaru: string): void {
  try {
    const map = bacaDemoPasswordMap()
    map[idKaryawan.trim()] = passwordBaru
    localStorage.setItem(KUNCI_DEMO_PW, JSON.stringify(map))
  } catch {
    /* abaikan */
  }
}

/**
 * Verifikasi password di mode demo/offline:
 * - Jika user belum pernah mengganti password → wajib cocok dengan PASSWORD_DEFAULT dan kembalikan wajibGanti: true.
 * - Jika user sudah mengganti password → cocokkan dengan password yang disimpan di localStorage.
 */
export function verifikasiLoginDemo(
  idKaryawan: string,
  password: string,
): { cocok: boolean; wajibGanti: boolean } {
  const map = bacaDemoPasswordMap()
  const tersimpan = map[idKaryawan.trim()]
  if (!tersimpan) {
    return { cocok: password === PASSWORD_DEFAULT, wajibGanti: true }
  }
  return { cocok: password === tersimpan, wajibGanti: false }
}
