import type { Peran } from '@/app/navigation/menuConfig'
import { apiUrl } from '@/app/api/klien'

/** Profil pengguna dari `GET /api/auth/sesi` (FR-RBAC-002). */
export interface ProfilServer {
  id_karyawan: string
  nama: string
  unit_usaha: string
  divisi: string
  departemen: string
  jabatan: string | null
  peran: Peran[]
  cakupan: { semua_departemen: boolean; divisi: string[]; departemen: string[] }
}

export type HasilApi<T> =
  | { ok: true; data: T }
  | { ok: false; offline: true }
  | { ok: false; offline?: false; kode: string; pesan: string }

async function panggil<T>(url: string, init?: RequestInit): Promise<HasilApi<T>> {
  try {
    const res = await fetch(url, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      ...init,
    })
    const tipe = res.headers.get('content-type') ?? ''
    // Preview Figma Make / hosting statis tanpa /api → balasan HTML → anggap offline (mode demo lokal).
    if (!tipe.includes('application/json')) return { ok: false, offline: true }
    const data = (await res.json()) as Record<string, unknown>
    if (!res.ok) {
      const err = (data.error ?? {}) as { kode?: string; pesan?: string }
      return {
        ok: false,
        kode: err.kode ?? 'E-SRV-001',
        pesan: err.pesan ?? 'Permintaan ditolak server',
      }
    }
    return { ok: true, data: data as T }
  } catch {
    return { ok: false, offline: true }
  }
}

export function loginServer(idKaryawan: string, password: string) {
  return panggil<{ ok: true; wajib_ganti_password?: boolean; pengguna: ProfilServer }>(apiUrl('auth', 'login'), {
    method: 'POST',
    body: JSON.stringify({ id_karyawan: idKaryawan, password }),
  })
}

export function gantiPasswordServer(passwordBaru: string, konfirmasiPassword: string) {
  return panggil<{ ok: true }>(apiUrl('auth', 'ganti-password'), {
    method: 'POST',
    body: JSON.stringify({ password_baru: passwordBaru, konfirmasi_password: konfirmasiPassword }),
  })
}

export function sesiServer() {
  return panggil<{ pengguna: ProfilServer }>(apiUrl('auth', 'sesi'))
}

export function logoutServer() {
  return panggil<{ ok: true }>(apiUrl('auth', 'logout'), { method: 'POST' })
}

export interface ProfilKaryawan {
  nama: string
  jabatan: string | null
  divisi: string
  departemen: string
  role: string | null
  foto_profil: string | null
}

export function profilServer(foto?: string) {
  return panggil<ProfilKaryawan>(apiUrl('auth', 'profil'), foto === undefined ? undefined : {
    method: 'POST', body: JSON.stringify({ foto_profil: foto }),
  })
}
