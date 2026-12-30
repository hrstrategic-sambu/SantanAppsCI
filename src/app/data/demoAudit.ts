/**
 * DATA DUMMY audit trail (Fase Demo) — deterministik, hanya untuk menguji filter/paginasi/ekspor.
 * Produksi: `GET /api/audit` dari tabel `audit_trail` (append-only, BR-803).
 */

export interface BarisAudit {
  id: string
  waktu: string
  pelaku: string
  modul: string
  entitas: string
  aksi: string
  nilai: string
  alasan: string
}

export const MODUL_AUDIT = [
  'MASTER_KARYAWAN',
  'MASTER_KPI',
  'PENILAIAN_IDEATION',
  'CHARTER',
  'PENILAIAN_AKHIR',
  'POIN',
  'EKSPOR',
  'KIRIM_POJS',
] as const

export const AKSI_AUDIT = ['BUAT', 'UBAH', 'NILAI', 'SETUJUI', 'EKSPOR', 'KIRIM', 'KOREKSI'] as const

const PELAKU = [
  '20180123 · Rina Sitorus',
  '20190214 · Andi Pratama',
  '20170311 · Sri Wahyuni',
  '20200455 · Budi Santoso',
  '20160089 · Maya Lestari',
]

const NILAI_CONTOH = [
  'NILAI 62 → 78',
  'BOBOT 0,15 → 0,20',
  'STATUS DIAJUKAN → DINILAI',
  'SALDO POIN 120 → 220',
  'STATUS AKTIF → NONAKTIF',
  'TARGET 1,00 → 1,50',
  'VERSI EKSPOR 1 → 2',
  'SAVING 0,00 → 48,50 Jt',
]

const ALASAN_CONTOH = [
  'Perbaikan data master (FR-MK-004)',
  'Koreksi penilaian panelis (BR-504)',
  'Persetujuan Komite (BR-305)',
  'Permintaan PIC departemen',
  '',
  'Rekonsiliasi saldo poin (BR-604)',
]

/** LCG sederhana → baris audit selalu sama setiap render (tidak memakai Math.random). */
function pembangkitAcak(seed: number) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}

export const BARIS_AUDIT: BarisAudit[] = (() => {
  const acak = pembangkitAcak(20260101)
  const hasil: BarisAudit[] = []

  for (let i = 0; i < 68; i += 1) {
    const modul = MODUL_AUDIT[Math.floor(acak() * MODUL_AUDIT.length)]
    const aksi = AKSI_AUDIT[Math.floor(acak() * AKSI_AUDIT.length)]
    const pelaku = PELAKU[Math.floor(acak() * PELAKU.length)]
    const bulan = 1 + Math.floor(acak() * 11)
    const hari = 1 + Math.floor(acak() * 28)
    const jam = String(8 + Math.floor(acak() * 10)).padStart(2, '0')
    const menit = String(Math.floor(acak() * 60)).padStart(2, '0')
    const nomorIde = String(1 + Math.floor(acak() * 240)).padStart(4, '0')

    hasil.push({
      id: `AUD-${String(i + 1).padStart(4, '0')}`,
      waktu: `2026-${String(bulan).padStart(2, '0')}-${String(hari).padStart(2, '0')} ${jam}:${menit}`,
      pelaku,
      modul,
      entitas: modul === 'MASTER_KARYAWAN' ? `NIK ${10000000 + Math.floor(acak() * 8999999)}` : `IDEA-2026-${nomorIde}`,
      aksi,
      nilai: NILAI_CONTOH[Math.floor(acak() * NILAI_CONTOH.length)],
      alasan: ALASAN_CONTOH[Math.floor(acak() * ALASAN_CONTOH.length)],
    })
  }

  return hasil.sort((a, b) => (a.waktu < b.waktu ? 1 : a.waktu > b.waktu ? -1 : 0))
})()
