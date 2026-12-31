import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'

const KOLOM_UBAH = [
  'bobot',
  'target_default',
  'definisi',
  'indikator_penilaian',
  'definisi_peran',
  'satuan',
  'metode_pengukuran',
  'aturan',
  'formula',
  'formula_jenis',
  'ber_cap',
  'aktif',
] as const

/**
 * PATCH /api/master/kpi/{kode} — PR-202
 * Ubah BOBOT / TARGET / definisi. Σ BOBOT per PERAN = 1,00 dijaga trigger DB
 * (`periksa_total_bobot_kpi` → E-KPI-001). Audit MASTER_KPI/UBAH dengan nilai sebelum–sesudah.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'PATCH') {
    tolakMetode(res, ['PATCH'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'master_kpi.ubah')
  if (!pengguna) return

  const kode = kueri(req, 'kode')
  if (!kode) {
    kirimGalat(res, 'E-VAL-001', { field: 'kode' })
    return
  }

  const body = badan(req)
  const perubahan: Record<string, unknown> = {}
  for (const kolom of KOLOM_UBAH) {
    if (kolom in body) perubahan[kolom] = body[kolom]
  }
  if (Object.keys(perubahan).length === 0) {
    kirimGalat(res, 'E-VAL-001', { field: 'tidak ada kolom yang diubah', kolom: KOLOM_UBAH })
    return
  }

  if ('bobot' in perubahan) {
    const bobot = Number(perubahan.bobot)
    if (!Number.isFinite(bobot) || bobot <= 0 || bobot > 1) {
      kirimGalat(res, 'E-VAL-001', { field: 'bobot', nilai: perubahan.bobot })
      return
    }
    perubahan.bobot = bobot
  }
  if ('target_default' in perubahan) {
    const target = Number(perubahan.target_default)
    if (!Number.isFinite(target) || target <= 0) {
      kirimGalat(res, 'E-KPI-003', { field: 'target_default', nilai: perubahan.target_default })
      return
    }
    perubahan.target_default = target
  }

  const supabase = db()
  const { data: lamaData } = await supabase.from('master_kpi').select('*').eq('kode', kode).maybeSingle()
  if (!lamaData) {
    kirimGalat(res, 'E-VAL-001', { kode }, 'KODE KPI tidak ditemukan')
    return
  }
  const lama = lamaData as Record<string, unknown>

  const sebelum: Record<string, unknown> = {}
  for (const kolom of Object.keys(perubahan)) sebelum[kolom] = lama[kolom] ?? null

  const { error } = await supabase
    .from('master_kpi')
    .update({ ...perubahan, diperbarui_oleh: pengguna.id_karyawan })
    .eq('kode', kode)

  if (error) {
    if (error.message.includes('Total BOBOT')) {
      kirimGalat(res, 'E-KPI-001', { peran: lama.peran, pesan: error.message })
      return
    }
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'MASTER_KPI',
      entitas: 'KODE KPI',
      entitas_id: kode,
      aksi: 'UBAH',
      nilai_sebelum: sebelum,
      nilai_sesudah: perubahan,
      req,
    })
  } catch {
    // FR-AUDIT-001: gagal audit ⇒ batalkan perubahan (kompensasi karena REST tanpa transaksi gabungan).
    await supabase.from('master_kpi').update(sebelum).eq('kode', kode)
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, { ok: true, kode, berubah: Object.keys(perubahan) })
}
