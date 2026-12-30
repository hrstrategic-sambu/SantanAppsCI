import logoPs from '@/imports/logo-ps.png'
import logoRsup from '@/imports/logo-rsup.png'
import logoRstm from '@/imports/logo-rstm.png'
import logoGhs from '@/imports/logo-ghs.png'

export type GrupUnitUsaha = 'Sambu Group' | 'RSUP Group'

export interface UnitUsaha {
  /** ID internal unit */
  uid: string
  /** Singkatan unit (abbUnit PA), mis. PSJ / RSUP IND */
  kode: string
  /** Nama kanonik unit = nilai kolom `UNIT USAHA` pada master karyawan & ekspor POJS (BR-709) */
  unit: string
  /** Nama lengkap perusahaan */
  namaLengkap: string
  grup: GrupUnitUsaha
  logo: string
  alias: string[]
}

/**
 * Daftar unit usaha — disalin dari master PA (`DEFAULT_MASTER_COMPANY_ROWS`)
 * agar nilai `UNIT USAHA` di SANTAN identik dengan master PA/POJS tanpa normalisasi manual.
 */
export const UNIT_USAHA: UnitUsaha[] = [
  {
    uid: 'unit-psj',
    kode: 'PSJ',
    unit: 'PT Pulau Sambu (Jakarta)',
    namaLengkap: 'PT. Pulau Sambu (Jakarta)',
    grup: 'Sambu Group',
    logo: logoPs,
    alias: ['PT. Pulau Sambu (Jakarta)'],
  },
  {
    uid: 'unit-psg',
    kode: 'PSG',
    unit: 'PT Pulau Sambu (Guntung)',
    namaLengkap: 'PT. Pulau Sambu (Guntung)',
    grup: 'Sambu Group',
    logo: logoPs,
    alias: ['PT. Pulau Sambu (Guntung)'],
  },
  {
    uid: 'unit-pske',
    kode: 'PSKE',
    unit: 'PT Pulau Sambu (Kuala Enok)',
    namaLengkap: 'PT. Pulau Sambu (Kuala Enok)',
    grup: 'Sambu Group',
    logo: logoPs,
    alias: ['PT. Pulau Sambu (Kuala Enok)'],
  },
  {
    uid: 'unit-rsup-ind',
    kode: 'RSUP IND',
    unit: 'PT RSUP (Industry)',
    namaLengkap: 'PT. Riau Sakti United Plantations (Industry)',
    grup: 'RSUP Group',
    logo: logoRsup,
    alias: ['PT. Riau Sakti United Plantations (Industry)', 'RSUP-IND'],
  },
  {
    uid: 'unit-rsup-pkb',
    kode: 'RSUP PKB',
    unit: 'PT RSUP (Perkebunan)',
    namaLengkap: 'PT. Riau Sakti United Plantations (Perkebunan)',
    grup: 'RSUP Group',
    logo: logoRsup,
    alias: ['PT. Riau Sakti United Plantations (Perkebunan)', 'RSUP-PKB'],
  },
  {
    uid: 'unit-rstm',
    kode: 'RSTM',
    unit: 'PT RSTM',
    namaLengkap: 'PT. Riau Sakti Transmandiri',
    grup: 'RSUP Group',
    logo: logoRstm,
    alias: ['PT. Riau Sakti Transmandiri'],
  },
  {
    uid: 'unit-ghs',
    kode: 'GHS',
    unit: 'PT GHS',
    namaLengkap: 'PT. Guntung Hasratmakmur',
    grup: 'RSUP Group',
    logo: logoGhs,
    alias: ['PT. Guntung Hasratmakmur'],
  },
  {
    uid: 'unit-rsup-asd',
    kode: 'RSUP ASD',
    unit: 'PT RSUP ASD',
    namaLengkap: 'Agronomi Service Division',
    grup: 'RSUP Group',
    logo: logoRsup,
    alias: ['ASD', 'RSUP ASD', 'PT. RSUP ASD', 'PT RSUP (ASD)', 'RSUP-ASD'],
  },
]

function normalisasi(nilai: string): string {
  return nilai.trim().toUpperCase().replace(/\s+/g, ' ')
}

/** Cari unit usaha berdasarkan kode, nama kanonik, nama lengkap, atau alias. */
export function cariUnitUsaha(kodeAtauNama?: string | null): UnitUsaha | undefined {
  if (!kodeAtauNama) return undefined
  const target = normalisasi(kodeAtauNama)
  return UNIT_USAHA.find(
    (u) =>
      normalisasi(u.kode) === target ||
      normalisasi(u.unit) === target ||
      normalisasi(u.namaLengkap) === target ||
      u.alias.some((a) => normalisasi(a) === target),
  )
}

/** Logo unit usaha; bila tidak dikenal kembalikan string kosong (UI memakai ikon fallback). */
export function logoUnitUsaha(kodeAtauNama?: string | null): string {
  return cariUnitUsaha(kodeAtauNama)?.logo ?? ''
}
