/**
 * Parser & validator unggah Master Karyawan — format 12 kolom:
 * No | REG NO | ID KARYAWAN | NAMA | UNIT USAHA | DIVISI | DEPARTEMEN | BAGIAN | JABATAN | PERAN | KODE | ROLE
 * Header dipetakan berdasarkan nama (tidak peka huruf besar/kecil & spasi ganda).
 * ID KARYAWAN adalah kode unik sekaligus kredensial login → disimpan sebagai teks apa adanya.
 */
import type { Peran } from './auth'

export const PETA_KOLOM: Record<string, string> = {
  no: '_abaikan',
  'reg no': 'reg_no',
  'id karyawan': 'id_karyawan',
  nama: 'nama',
  'unit usaha': 'unit_usaha',
  divisi: 'divisi',
  departemen: 'departemen',
  departement: 'departemen',
  department: 'departemen',
  bagian: 'bagian',
  jabatan: 'jabatan',
  peran: 'peran_ci',
  kode: 'kode_kpi',
  role: 'role',
}

/** Header wajib (nama field DB) → label pada berkas, untuk pesan `E-MK-001` / `E-MK-002`. */
export const WAJIB: Array<[string, string]> = [
  ['id_karyawan', 'ID KARYAWAN'],
  ['nama', 'NAMA'],
  ['unit_usaha', 'UNIT USAHA'],
  ['divisi', 'DIVISI'],
  ['departemen', 'DEPARTEMEN'],
  ['peran_ci', 'PERAN'],
  ['kode_kpi', 'KODE'],
  ['role', 'ROLE'],
]

export const MAKS_PANJANG: Record<string, number> = { id_karyawan: 64, nama: 255, unit_usaha: 128 }

export const PERAN_CI_SAH = ['CIS2', 'CIS1', 'CIA1', 'NON1', 'NON2']
export const PERAN_APLIKASI_SAH: Peran[] = [
  'KARYAWAN',
  'PIC_DEPARTEMEN',
  'CI_ADVOCATE',
  'PANELIS',
  'KOMITE',
  'FINANCE',
  'ADMINISTRATOR',
]
const ALIAS_ROLE: Record<string, Peran> = {
  PIC: 'PIC_DEPARTEMEN',
  PIC_DEPT: 'PIC_DEPARTEMEN',
  CI: 'CI_ADVOCATE',
  ADVOCATE: 'CI_ADVOCATE',
  ADMIN: 'ADMINISTRATOR',
}

/** ID KARYAWAN: teks tanpa spasi (huruf, angka, titik, garis bawah, minus) — dipakai sebagai username login. */
export const POLA_ID_KARYAWAN = /^[A-Za-z0-9._-]+$/

export function normalHeader(teks: unknown): string {
  return String(teks ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/** Petakan header berkas → indeks kolom. Mengembalikan daftar label wajib yang hilang. */
export function petakanHeader(barisHeader: unknown[]): { indeks: Record<string, number>; hilang: string[] } {
  const indeks: Record<string, number> = {}
  barisHeader.forEach((sel, i) => {
    const field = PETA_KOLOM[normalHeader(sel)]
    if (field && field !== '_abaikan' && !(field in indeks)) indeks[field] = i
  })
  const hilang = WAJIB.filter(([field]) => !(field in indeks)).map(([, label]) => label)
  return { indeks, hilang }
}

/** ROLE → daftar peran aplikasi (dipisah koma / titik koma / garis miring) + nilai yang tidak dikenal. */
export function parseRole(teks: string): { peran: Peran[]; tidakDikenal: string[] } {
  const peran: Peran[] = []
  const tidakDikenal: string[] = []
  for (const bagian of teks.split(/[,;/]/)) {
    const kunci = bagian.trim().toUpperCase().replace(/[\s-]+/g, '_')
    if (!kunci) continue
    const p = (PERAN_APLIKASI_SAH as string[]).includes(kunci) ? (kunci as Peran) : ALIAS_ROLE[kunci]
    if (p) {
      if (!peran.includes(p)) peran.push(p)
    } else {
      tidakDikenal.push(bagian.trim())
    }
  }
  return { peran, tidakDikenal }
}

export interface GalatBaris {
  kode: string
  alasan: string
}

export interface DataKaryawan {
  id_karyawan: string
  reg_no: string | null
  nama: string
  unit_usaha: string
  divisi: string
  departemen: string
  bagian: string | null
  jabatan: string | null
  peran_ci: string
  kode_kpi: string
  role: string
}

export interface HasilBaris {
  data: DataKaryawan | null
  peranAplikasi: Peran[]
  galat: GalatBaris | null
}

function tolak(kode: string, alasan: string): HasilBaris {
  return { data: null, peranAplikasi: [], galat: { kode, alasan } }
}

/**
 * Validasi satu baris. `kpiPeran` = peta master_kpi.kode → peran (untuk cek KODE ↔ PERAN).
 * Urutan: E-MK-002 kosong → 012 format ID → 008 panjang → 013 PERAN → 014 KODE → 015 ROLE.
 */
export function validasiBaris(mentah: Record<string, string>, kpiPeran: Map<string, string>): HasilBaris {
  const teks = (field: string): string => String(mentah[field] ?? '').trim()

  const kosong = WAJIB.filter(([field]) => !teks(field)).map(([, label]) => label)
  if (kosong.length > 0) return tolak('E-MK-002', `Kolom wajib kosong: ${kosong.join(', ')}`)

  const id = teks('id_karyawan')
  if (!POLA_ID_KARYAWAN.test(id)) {
    return tolak(
      'E-MK-012',
      `ID KARYAWAN "${id}" tidak valid — hanya huruf, angka, titik, garis bawah, atau minus tanpa spasi (dipakai sebagai login)`,
    )
  }

  const terlaluPanjang = Object.entries(MAKS_PANJANG)
    .filter(([field, maks]) => teks(field).length > maks)
    .map(([field, maks]) => `${field} > ${maks}`)
  if (terlaluPanjang.length > 0) return tolak('E-MK-008', `Panjang melebihi batas: ${terlaluPanjang.join(', ')}`)

  const peranCi = teks('peran_ci').toUpperCase()
  if (!PERAN_CI_SAH.includes(peranCi)) {
    return tolak('E-MK-013', `PERAN "${teks('peran_ci')}" tidak dikenal (pilihan: ${PERAN_CI_SAH.join(', ')})`)
  }

  const kode = teks('kode_kpi').toUpperCase()
  const peranKode = kpiPeran.get(kode)
  if (!peranKode) return tolak('E-MK-014', `KODE "${teks('kode_kpi')}" tidak ada di Master KPI`)
  if (peranKode !== peranCi) return tolak('E-MK-014', `KODE ${kode} milik PERAN ${peranKode}, bukan ${peranCi}`)

  const { peran, tidakDikenal } = parseRole(teks('role'))
  if (tidakDikenal.length > 0 || peran.length === 0) {
    return tolak(
      'E-MK-015',
      `ROLE tidak dikenal: ${tidakDikenal.join(', ') || teks('role')} (pilihan: ${PERAN_APLIKASI_SAH.join(', ')})`,
    )
  }

  return {
    data: {
      id_karyawan: id,
      reg_no: teks('reg_no') || null,
      nama: teks('nama'),
      unit_usaha: teks('unit_usaha'),
      divisi: teks('divisi'),
      departemen: teks('departemen'),
      bagian: teks('bagian') || null,
      jabatan: teks('jabatan') || null,
      peran_ci: peranCi,
      kode_kpi: kode,
      role: peran.join(', '),
    },
    peranAplikasi: peran,
    galat: null,
  }
}

/** Cakupan bawaan saat peran dari unggahan baru dibuat (constraint pengguna_peran_cakupan_cek). */
export function cakupanBawaan(
  peran: Peran,
  k: { divisi: string; departemen: string },
): { semua_departemen: boolean; cakupan_divisi: string[]; cakupan_departemen: string[] } {
  if (peran === 'PIC_DEPARTEMEN') return { semua_departemen: false, cakupan_divisi: [], cakupan_departemen: [k.departemen] }
  if (peran === 'CI_ADVOCATE') return { semua_departemen: false, cakupan_divisi: [k.divisi], cakupan_departemen: [] }
  if (peran === 'PANELIS' || peran === 'KOMITE' || peran === 'FINANCE') {
    return { semua_departemen: true, cakupan_divisi: [], cakupan_departemen: [] }
  }
  return { semua_departemen: false, cakupan_divisi: [], cakupan_departemen: [] }
}
