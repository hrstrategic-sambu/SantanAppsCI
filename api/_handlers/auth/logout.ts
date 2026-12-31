import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimJson, tolakMetode } from '../../_lib/http'
import { catatAudit } from '../../_lib/audit'
import { bacaCookie, hapusCookieSesi, hashToken } from '../../_lib/auth'

/**
 * POST /api/auth/logout — FR-AUTH-003
 * Cabut sesi (`dicabut_pada = now()`), hapus cookie, tulis audit AUTH/KELUAR.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }

  const token = bacaCookie(req)
  if (token) {
    const supabase = db()
    const { data: sesiData } = await supabase
      .from('sesi_pengguna')
      .select('id, id_karyawan, dicabut_pada')
      .eq('token_hash', hashToken(token))
      .is('dicabut_pada', null)
      .maybeSingle()

    const sesi = sesiData as { id: string; id_karyawan: string } | null
    if (sesi) {
      await supabase.from('sesi_pengguna').update({ dicabut_pada: new Date().toISOString() }).eq('id', sesi.id)
      const { data: karyawan } = await supabase
        .from('master_karyawan')
        .select('nama')
        .eq('id_karyawan', sesi.id_karyawan)
        .maybeSingle()
      const nama = (karyawan as { nama?: string } | null)?.nama ?? sesi.id_karyawan
      await catatAudit({
        pelaku: { id_karyawan: sesi.id_karyawan, nama },
        modul: 'AUTH',
        entitas: 'SESI',
        entitas_id: sesi.id_karyawan,
        aksi: 'KELUAR',
        req,
      })
    }
  }

  hapusCookieSesi(res)
  kirimJson(res, 200, { ok: true })
}
