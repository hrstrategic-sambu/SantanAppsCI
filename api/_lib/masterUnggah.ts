/** Parser & validator unggah Master Karyawan (FR-MK-001…FR-MK-004, D-01, Lampiran E). */

export const PETA_KOLOM: Record<string, string> = {
  no: '_abaikan',
  'reg no': 'reg_no',
  'id karyawan': 'id_karyawan',
  nama: 'nama',
  divisi: 'divisi',
  departement: 'departemen',
  department: 'departemen',
  bagian: 'bagian',
  jabatan: 'jabatan',
  joindate: 'join_date',
  'no telegram': 'no_telegram',
  'corporate email': 'corporate_email',
  'reg no ap1': 'reg_no_ap1',
  'reg no ap2': 'reg_no_ap2',
  role: 'role',
  groupings: 'groupings',
  'status karyawan': 'status_karyawan',
  'keterangan status karyawan': 'keterangan_status_karyawan',
  'tgl efektif': 'tgl_efektif',
  'unit usaha': 'unit_usaha',
}

/** Header wajib (nama field DB) → label untuk pesan galat E-MK-001. */
export const WAJIB: Array<[string, string]> = [
  ['id_karyawan', 'ID Karyawan'],
  ['nama', 'Nama'],
  ['divisi', 'Divisi'],
  ['departemen', 'Departement'],
  ['role', 'Role'],
  ['groupings', 'Groupings'],
  ['status_karyawan', 'Status Karyawan'],
  ['unit_usaha', 'Unit Usaha'],
]

export const MAKS_PANJANG: Record<string, number> = { id_karyawan: 64, nama: 255, unit_usaha: 128 }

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

export function tanggalDmyKeIso(teks: unknown): string | null {
  const s = String(teks ?? '').trim()
  if (!s) return null
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!m) return null
  const [d, bln, th] = [Number(m[1]), Number(m[2]), Number(m[3])]
  if (bln < 1 || bln > 12 || d < 1 || d > 31) return null
  const dt = new Date(Date.UTC(th, bln - 1, d))
  if (dt.getUTCFullYear() !== th || dt.getUTCMonth() !== bln - 1 || dt.getUTCDate() !== d) return null
  return dt.toISOString().slice(0, 10)
}

export function emailValid(teks: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(teks)
}

export interface GalatBaris {
  kode: string
  alasan: string
}

export interface HasilBaris {
  data: Record<string, string | null> | null
  galat: GalatBaris | null
}

/** Validasi satu baris data (FR-MK-002). Urutan: E-MK-002 → 006 → 007 → 008 → 004 → 005. */
export function validasiBaris(mentah: Record<string, string>): HasilBaris {
  const teks = (field: string): string => String(mentah[field] ?? '').trim()

  const kosong = WAJIB.filter(([field]) => !teks(field)).map(([, label]) => label)
  if (kosong.length > 0) {
    return { data: null, galat: { kode: 'E-MK-002', alasan: `Kolom wajib kosong: ${kosong.join(', ')}` } }
  }
  if (!teks('unit_usaha')) {
    return { data: null, galat: { kode: 'E-MK-006', alasan: 'Unit Usaha kosong (D-01)' } }
  }
  if (!teks('status_karyawan')) {
    return { data: null, galat: { kode: 'E-MK-007', alasan: 'Status Karyawan kosong' } }
  }
  const terlaluPanjang = Object.entries(MAKS_PANJANG)
    .filter(([field, maks]) => teks(field).length > maks)
    .map(([field, maks]) => `${field} > ${maks}`)
  if (terlaluPanjang.length > 0) {
    return { data: null, galat: { kode: 'E-MK-008', alasan: `Panjang melebihi batas: ${terlaluPanjang.join(', ')}` } }
  }

  const joinDate = tanggalDmyKeIso(teks('join_date'))
  if (teks('join_date') && !joinDate) {
    return { data: null, galat: { kode: 'E-MK-004', alasan: 'Joindate bukan format DD/MM/YYYY yang valid' } }
  }
  const tglEfektif = tanggalDmyKeIso(teks('tgl_efektif'))
  if (teks('tgl_efektif') && !tglEfektif) {
    return { data: null, galat: { kode: 'E-MK-004', alasan: 'Tgl Efektif bukan format DD/MM/YYYY yang valid' } }
  }
  const email = teks('corporate_email')
  if (email && !emailValid(email)) {
    return { data: null, galat: { kode: 'E-MK-005', alasan: 'Corporate Email tidak berformat email valid' } }
  }

  const data: Record<string, string | null> = {
    id_karyawan: teks('id_karyawan'),
    nama: teks('nama'),
    unit_usaha: teks('unit_usaha'),
    divisi: teks('divisi'),
    departemen: teks('departemen'),
    bagian: teks('bagian') || null,
    jabatan: teks('jabatan') || null,
    role: teks('role'),
    groupings: teks('groupings'),
    status_karyawan: teks('status_karyawan'),
    keterangan_status_karyawan: teks('keterangan_status_karyawan') || null,
    reg_no: teks('reg_no') || null,
    reg_no_ap1: teks('reg_no_ap1') || null,
    reg_no_ap2: teks('reg_no_ap2') || null,
    join_date: joinDate,
    tgl_efektif: tglEfektif,
    no_telegram: teks('no_telegram') || null,
    corporate_email: email || null,
  }
  return { data, galat: null }
}
