import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'

/**
 * GET /api/kriteria — FR-SET-004 / FR-AKH-001 (PR-105, PR-504): 5 pilar charter (BR-403) +
 * item penilaian akhir per kelompok (SS 9 item / QCC-QCP 11 item DMAIC — BR-406). Item akhir
 * dimuat dari sheet E-SANTAN atau diisi Komite lewat POST /api/kriteria/akhir.
 * Izin `kriteria.baca`.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'kriteria.baca')
  if (!pengguna) return

  const supabase = db()
  const [charterQ, akhirQ] = await Promise.all([
    supabase.from('master_kriteria_charter').select('kode, urutan, nama, bobot, aktif').order('urutan', { ascending: true }),
    supabase
      .from('master_kriteria_akhir')
      .select('id, kode, kelompok, tahap, urutan, nama, bobot, panduan, aktif')
      .order('kelompok', { ascending: true })
      .order('urutan', { ascending: true }),
  ])
  if (charterQ.error || akhirQ.error) {
    kirimGalat(res, 'E-SRV-001', { pesan: charterQ.error?.message ?? akhirQ.error?.message ?? 'gagal memuat kriteria' })
    return
  }
  const akhir = (akhirQ.data ?? []) as Array<{ kelompok: string } & Record<string, unknown>>
  const ss = akhir.filter((a) => a.kelompok === 'SS')
  const qcc = akhir.filter((a) => a.kelompok === 'QCC_QCP')

  kirimJson(res, 200, {
    charter: charterQ.data ?? [],
    akhir: { SS: ss, QCC_QCP: qcc },
    jumlah: { SS: ss.length, QCC_QCP: qcc.length },
    target_jumlah: { SS: 9, QCC_QCP: 11 },
  })
}
