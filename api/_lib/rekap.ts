import { createHash } from 'node:crypto'

/** 16 kolom ekspor POJS — urutan & judul persis BR-707. */
export const KOLOM_EKSPOR_16 = [
  'No',
  'ID KARYAWAN',
  'NAMA',
  'UNIT USAHA',
  'DIVISI',
  'DEPARTEMEN',
  'PERAN',
  'DEFINISI PERAN',
  'KODE',
  'INDIKATOR PENILAIAN',
  'DEFINISI',
  'NILAI',
  'BOBOT',
  'TARGET',
  'SCORE',
  'DATA PENDUKUNG',
]

/**
 * SCORE per baris (FR-KPI-003 / BR-701):
 * MIN_RASIO_CAP = MIN(NILAI/TARGET,1)×BOBOT · RASIO_TANPA_CAP = NILAI/TARGET×BOBOT ·
 * NILAI_PER100_CAP = MIN((NILAI/100)/TARGET,1)×BOBOT. NILAI null ⇒ SCORE 0 (BR-703).
 */
export function hitungScore(formulaJenis: string, nilai: number | null, target: number, bobot: number): number {
  if (nilai === null || !Number.isFinite(nilai) || target <= 0) return 0
  let rasio: number
  if (formulaJenis === 'RASIO_TANPA_CAP') rasio = nilai / target
  else if (formulaJenis === 'NILAI_PER100_CAP') rasio = Math.min(nilai / 100 / target, 1)
  else rasio = Math.min(nilai / target, 1)
  return Math.round(rasio * bobot * 10000) / 10000
}

export function checksumRekap(baris: unknown): string {
  return createHash('sha256').update(JSON.stringify(baris)).digest('hex').slice(0, 32)
}

export interface ProyekPendukung {
  judul: string
  kategori: string | null
  fase: string
  progres: number
  saving?: number | null
}

/** DATA PENDUKUNG format D-03 (FR-REK-005): `• <Judul> [<KATEGORI> - <FASE> (<progres>%)]`, dipisah `; `. */
export function formatDataPendukung(proyek: ProyekPendukung[]): string | null {
  if (proyek.length === 0) return null
  return proyek
    .map((p) => {
      const dasar = `• ${p.judul} [${p.kategori ?? '-'} - ${p.fase} (${Math.round(p.progres)}%)]`
      return p.saving && p.saving > 0 ? `${dasar} (saving terverifikasi Rp${p.saving})` : dasar
    })
    .join('; ')
}

/** Perkiraan fase & progres dari status tindak lanjut (dipakai untuk DATA PENDUKUNG). */
export function progresDariStatus(status: string | null): { fase: string; progres: number } {
  switch (status) {
    case 'SELESAI':
      return { fase: 'SELESAI', progres: 100 }
    case 'DIJALANKAN':
      return { fase: 'DIJALANKAN', progres: 50 }
    case 'PERSIAPAN_PERSETUJUAN':
      return { fase: 'PERSIAPAN', progres: 25 }
    case 'ANTRIAN':
      return { fase: 'ANTRIAN', progres: 10 }
    case 'DITUNDA':
      return { fase: 'DITUNDA', progres: 30 }
    case 'DITUTUP':
      return { fase: 'DITUTUP', progres: 0 }
    default:
      return { fase: 'DIAJUKAN', progres: 0 }
  }
}

export interface BarisRekapEkspor {
  urutan: number
  nik: string
  nama_lengkap: string
  unit_usaha: string
  divisi: string
  departemen: string
  peran: string
  definisi_peran: string
  kode_kpi: string
  indikator_penilaian: string
  definisi: string
  nilai: number | null
  bobot: number
  target: number
  score: number
  data_pendukung: string | null
}

/**
 * Susun matriks 16 kolom siap POJS + validasi pra-unduh BR-708:
 * kolom wajib `ID KARYAWAN`/`NAMA`/`UNIT USAHA`; duplikat `ID KARYAWAN` dengan NAMA berbeda ⇒
 * `E-REK-001`; duplikat dengan NAMA sama = multi-baris indikator (sah).
 */
export function susunEkspor(
  baris: BarisRekapEkspor[],
): { rows: Array<Array<string | number>>; galat: { nik: string; nama: string[] } | null } {
  const namaPerNik = new Map<string, string>()
  for (const b of baris) {
    if (!b.nik || !b.nama_lengkap || !b.unit_usaha) {
      return { rows: [], galat: { nik: b.nik ?? '-', nama: [b.nama_lengkap ?? '-'] } }
    }
    const ada = namaPerNik.get(b.nik)
    if (ada && ada !== b.nama_lengkap) {
      return { rows: [], galat: { nik: b.nik, nama: [ada, b.nama_lengkap] } }
    }
    namaPerNik.set(b.nik, b.nama_lengkap)
  }

  const rows = baris.map((b, i) => [
    i + 1,
    b.nik,
    b.nama_lengkap,
    b.unit_usaha,
    b.divisi,
    b.departemen,
    b.peran,
    b.definisi_peran,
    b.kode_kpi,
    b.indikator_penilaian,
    b.definisi,
    b.nilai === null ? '-' : b.nilai,
    b.bobot,
    b.target,
    b.score,
    b.data_pendukung ?? '',
  ])
  return { rows, galat: null }
}
