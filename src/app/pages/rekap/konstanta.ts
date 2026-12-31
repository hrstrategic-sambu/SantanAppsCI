/** Label & format tampilan modul Rekap (BR-701…BR-713). */

export { KELAS_INPUT } from '@/app/pages/charter/sesiKonstanta'

export const KELAS_STATUS_REKAP: Record<string, string> = {
  DRAF: 'bg-[#FDF3E6] text-[#8A5A17]',
  FINAL: 'bg-[#E6F4EE] text-[#1E5C3A]',
}

export const KELAS_STATUS_INTERNAL: Record<string, string> = {
  'NILAI LEBIH DARI 70%': 'bg-[#E6F4EE] text-[#1E5C3A]',
  'NILAI KURANG DARI 70%': 'bg-[#FBECE5] text-[#8A3B22]',
}

export function tanggalWaktu(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function angka(nilai: number | null | undefined, desimal = 2): string {
  if (nilai === null || nilai === undefined) return '—'
  return Number(nilai).toLocaleString('id-ID', { maximumFractionDigits: desimal })
}
