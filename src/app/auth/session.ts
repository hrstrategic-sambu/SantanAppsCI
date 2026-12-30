import type { Peran } from '@/app/navigation/menuConfig'

/** Sesi Fase Demo (D-08): disimpan di localStorage; produksi memakai cookie HttpOnly + server. */
export interface SesiDemo {
  idKaryawan: string
  nama: string
  unit: string
  peran: Peran[]
}

const KUNCI_SESI = 'santan_sesi_v1'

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
