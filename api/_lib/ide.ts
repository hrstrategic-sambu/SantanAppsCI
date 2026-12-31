/** Validator bersama modul Ideation (BR-301, BR-303, BR-808). */

export const ASPEK_SAH = [
  'QUALITY',
  'COST',
  'DELIVERY',
  'SAFETY',
  'MORALE',
  'PRODUCTIVITY',
  'ENVIRONMENT',
  'IMAGE',
]

export const MIME_SAH = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
export const MAKS_BYTE = 5 * 1024 * 1024
export const BUCKET_LAMPIRAN = 'santan-lampiran'

/** Folder lampiran milik pengusul; path di luar folder ini ditolak saat ide dikirim. */
export function prefiksLampiranIde(nik: string): string {
  return `ide/${nik.replace(/[^A-Za-z0-9_-]/g, '_')}/`
}

/** Teks rich-text (HTML) dianggap kosong bila tanpa isi selain tag/spasi. */
export function htmlKosong(html: string): boolean {
  return html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').trim() === ''
}

export interface TargetInput {
  aspek: string
  target: string
}

/** Kode departemen cadangan untuk IDEA CODE bila `master_departemen.kode_dept` belum diisi. */
export function kodeDeptCadangan(departemen: string): string {
  const bersih = departemen.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return (bersih.slice(0, 3) || 'GEN').padEnd(3, 'X')
}

/** Target QCDSMPEI: minimal 1 aspek, aspek unik, isi 1–500 karakter (BR-301). */
export function bacaTarget(nilai: unknown): { target: TargetInput[]; valid: boolean } {
  const mentah = Array.isArray(nilai) ? (nilai as unknown[]) : []
  const target: TargetInput[] = []
  for (const item of mentah) {
    const t = (item ?? {}) as { aspek?: unknown; target?: unknown }
    const aspek = String(t.aspek ?? '').toUpperCase()
    const isi = String(t.target ?? '').trim()
    if (ASPEK_SAH.includes(aspek) && isi.length >= 1 && isi.length <= 500) target.push({ aspek, target: isi })
  }
  const aspekUnik = new Set(target.map((t) => t.aspek))
  const valid = target.length >= 1 && aspekUnik.size === target.length
  return { target, valid }
}

export interface DokInput {
  path_storage: string
  nama_berkas: string
  ukuran_byte: number
  tipe_mime: string
}

/** Dokumentasi masalah: tipe terbatas + ukuran ≤ 5 MB → pelanggaran `E-IDE-002` (BR-301/BR-808). */
export function bacaDokumentasi(nilai: unknown): { dok: DokInput[]; galat?: Record<string, unknown> } {
  const mentah = Array.isArray(nilai) ? (nilai as unknown[]) : []
  const dok: DokInput[] = []
  for (const item of mentah) {
    const d = (item ?? {}) as Record<string, unknown>
    const path = String(d.path_storage ?? '').trim()
    const nama = String(d.nama_berkas ?? '').trim()
    const ukuran = Number(d.ukuran_byte)
    const mime = String(d.tipe_mime ?? '').toLowerCase()
    if (!path || !nama || !Number.isFinite(ukuran) || ukuran <= 0 || ukuran > MAKS_BYTE || !MIME_SAH.includes(mime)) {
      return { dok: [], galat: { tipe_mime: mime, ukuran_byte: ukuran, maks_byte: MAKS_BYTE, mime_sah: MIME_SAH } }
    }
    dok.push({ path_storage: path, nama_berkas: nama, ukuran_byte: ukuran, tipe_mime: mime })
  }
  return { dok }
}

/** Angka opsional: kosong/undefined → null; bukan angka atau negatif → NaN (pemanggil menolak). */
export function angkaAtauNull(nilai: unknown): number | null {
  if (nilai === undefined || nilai === null || nilai === '') return null
  const n = Number(nilai)
  return Number.isFinite(n) ? n : NaN
}
