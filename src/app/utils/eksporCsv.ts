import * as XLSX from 'xlsx'
import type { BarisAudit } from '@/app/data/demoAudit'

/** Ekspor baris audit ke CSV (memakai SheetJS / xlsx, sama seperti ekspor 16 kolom POJS). */
export function eksporAuditCsv(baris: BarisAudit[]): string {
  const data = baris.map((b) => ({
    ID: b.id,
    Waktu: b.waktu,
    Pelaku: b.pelaku,
    Modul: b.modul,
    Entitas: b.entitas,
    Aksi: b.aksi,
    'Sebelum → Sesudah': b.nilai,
    Alasan: b.alasan || '-',
  }))

  const worksheet = XLSX.utils.json_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'AuditTrail')

  const namaBerkas = `audit-trail-santan-${new Date().toISOString().slice(0, 10)}.csv`
  XLSX.writeFile(workbook, namaBerkas, { bookType: 'csv' })
  return namaBerkas
}
