/** Label, warna, dan helper tampilan sesi panelis & penilaian akhir (BR-407…BR-410). */

export const JENIS_SESI_UI: Array<{ kode: string; label: string }> = [
  { kode: 'PRESENTASI_CHARTER', label: 'Presentasi Charter' },
  { kode: 'PENILAIAN_AKHIR', label: 'Penilaian Akhir' },
]

export const LABEL_JENIS_SESI: Record<string, string> = {
  PRESENTASI_CHARTER: 'Presentasi Charter',
  PENILAIAN_AKHIR: 'Penilaian Akhir',
}

export const KELAS_STATUS_SESI: Record<string, string> = {
  TERJADWAL: 'bg-[#EAEFF9] text-[#1E3A6E]',
  DIBUKA: 'bg-[#E6F4EE] text-[#1E5C3A]',
  DITUTUP: 'bg-[#ECEFF8] text-slate-500',
}

export const LABEL_STATUS_SESI: Record<string, string> = {
  TERJADWAL: 'Terjadwal',
  DIBUKA: 'Dibuka',
  DITUTUP: 'Ditutup',
}

export function labelJenisSesi(kode: string): string {
  return LABEL_JENIS_SESI[kode] ?? kode
}

export function labelStatusSesi(kode: string): string {
  return LABEL_STATUS_SESI[kode] ?? kode
}

/** Tanggal `YYYY-MM-DD` → `31 Des 2026`. */
export function tanggalPendek(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(`${String(iso).slice(0, 10)}T00:00:00`)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}

/** NIK disamarkan untuk tampilan panelis: 3 karakter awal + ••• + 4 karakter akhir. */
export function samarNik(nik: string): string {
  if (nik.length <= 7) return nik
  return `${nik.slice(0, 3)}•••${nik.slice(-4)}`
}

export const KELAS_INPUT =
  'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-[#1A284F]'
