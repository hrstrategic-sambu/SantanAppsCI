import type { VercelRequest } from '@vercel/node'
import { db } from './supabase'
import { ambilIp } from './http'

/** Pelaku audit ringkas (FR-AUDIT-001). Tanpa pelaku → aksi SISTEM (FR-AUDIT-004). */
export interface PelakuAudit {
  id_karyawan?: string | null
  nama?: string | null
  peran?: string[]
}

export interface DataAudit {
  pelaku?: PelakuAudit | null
  modul: string
  entitas: string
  entitas_id?: string | null
  aksi: string
  nilai_sebelum?: unknown
  nilai_sesudah?: unknown
  alasan?: string | null
  req?: VercelRequest
}

/**
 * Tulis baris `audit_trail` (append-only, BR-803). Gagal audit ⇒ galat dilempar
 * sehingga aksi pemanggil harus dibatalkan (FR-AUDIT-001).
 */
export async function catatAudit(d: DataAudit): Promise<void> {
  const ua = d.req?.headers['user-agent']
  const { error } = await db()
    .from('audit_trail')
    .insert({
      pelaku_id_karyawan: d.pelaku?.id_karyawan ?? null,
      pelaku_nama: d.pelaku?.nama ?? 'SISTEM',
      pelaku_peran: d.pelaku?.peran?.length ? d.pelaku.peran.join(',') : 'SISTEM',
      modul: d.modul,
      entitas: d.entitas,
      entitas_id: d.entitas_id ?? null,
      aksi: d.aksi,
      nilai_sebelum: d.nilai_sebelum ?? null,
      nilai_sesudah: d.nilai_sesudah ?? null,
      alasan: d.alasan ?? null,
      ip: d.req ? ambilIp(d.req) : null,
      user_agent: typeof ua === 'string' ? ua : null,
    })
  if (error) throw new Error(`E-AUDIT-001: ${error.message}`)
}
