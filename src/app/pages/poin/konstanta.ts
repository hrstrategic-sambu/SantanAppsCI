/** Label & warna modul Poin (BR-601…BR-610). */

export const TAHAP_POIN: Array<{ kode: string; label: string }> = [
  { kode: 'IDE', label: 'IDE' },
  { kode: 'CHARTER', label: 'CHARTER' },
  { kode: 'GAGAL', label: 'GAGAL' },
  { kode: 'HASIL', label: 'HASIL' },
]

export const KELAS_TAHAP: Record<string, string> = {
  IDE: 'bg-[#EAEFF9] text-[#1E3A6E]',
  CHARTER: 'bg-[#E4F4F6] text-[#175A66]',
  GAGAL: 'bg-[#FBECE5] text-[#8A3B22]',
  HASIL: 'bg-[#E6F4EE] text-[#1E5C3A]',
}

export const JENIS_POIN: Array<{ kode: string; label: string }> = [
  { kode: 'MASUK', label: 'Masuk' },
  { kode: 'KOREKSI', label: 'Koreksi' },
]

export const STATUS_PENUKARAN: Array<{ kode: string; label: string }> = [
  { kode: 'DIAJUKAN', label: 'Diajukan (ditahan)' },
  { kode: 'SIAP_DIAMBIL', label: 'Siap diambil' },
  { kode: 'DISERAHKAN', label: 'Diserahkan (dipotong)' },
  { kode: 'DIBATALKAN', label: 'Dibatalkan (kembali)' },
]

export const KELAS_STATUS_PENUKARAN: Record<string, string> = {
  DIAJUKAN: 'bg-[#FDF3E6] text-[#8A5A17]',
  SIAP_DIAMBIL: 'bg-[#EAEFF9] text-[#1E3A6E]',
  DISERAHKAN: 'bg-[#E6F4EE] text-[#1E5C3A]',
  DIBATALKAN: 'bg-[#ECEFF8] text-slate-600',
}

export function labelStatusPenukaran(kode: string): string {
  return STATUS_PENUKARAN.find((s) => s.kode === kode)?.label ?? kode
}

export function tanggalPendek(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}
