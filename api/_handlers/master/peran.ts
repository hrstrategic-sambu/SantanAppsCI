import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin, type Peran } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'

const PERAN_SAH: Peran[] = [
  'KARYAWAN',
  'PIC_DEPARTEMEN',
  'CI_ADVOCATE',
  'PANELIS',
  'KOMITE',
  'FINANCE',
  'ADMINISTRATOR',
]

const KOLOM = 'id, id_karyawan, peran, semua_departemen, cakupan_divisi, cakupan_departemen, aktif, diberikan_pada, diberikan_oleh'

/**
 * /api/akses/peran — FR-RBAC-005 (hanya ADMINISTRATOR)
 * GET  ?id_karyawan=…  → daftar peran + cakupan
 * POST body { id_karyawan, peran, semua_departemen?, cakupan_divisi?, cakupan_departemen?, aktif? } → upsert
 * PATCH body sama → ubah baris yang sudah ada
 * Setiap perubahan menulis audit AKSES/UBAH_PERAN dengan nilai sebelum–sesudah.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'POST' && req.method !== 'PATCH') {
    tolakMetode(res, ['GET', 'POST', 'PATCH'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'akses.kelola')
  if (!pengguna) return

  const supabase = db()

  if (req.method === 'GET') {
    const idKaryawan = kueri(req, 'id_karyawan')
    const dasar = supabase.from('pengguna_peran').select(KOLOM).order('id_karyawan', { ascending: true })
    type Kueri = typeof dasar
    let q: Kueri = dasar
    if (idKaryawan) q = q.eq('id_karyawan', idKaryawan) as Kueri
    const { data, error } = await q
    if (error) {
      kirimGalat(res, 'E-SRV-001', { pesan: error.message })
      return
    }
    kirimJson(res, 200, { baris: data ?? [] })
    return
  }

  const body = badan(req)
  const idKaryawan = typeof body.id_karyawan === 'string' ? body.id_karyawan.trim() : ''
  const peran = typeof body.peran === 'string' ? (body.peran as Peran) : ('' as Peran)
  if (!idKaryawan || !PERAN_SAH.includes(peran)) {
    kirimGalat(res, 'E-VAL-001', { field: ['id_karyawan', 'peran'], peran_sah: PERAN_SAH })
    return
  }

  const payload = {
    id_karyawan: idKaryawan,
    peran,
    semua_departemen: Boolean(body.semua_departemen),
    cakupan_divisi: Array.isArray(body.cakupan_divisi) ? (body.cakupan_divisi as unknown[]).map(String) : [],
    cakupan_departemen: Array.isArray(body.cakupan_departemen)
      ? (body.cakupan_departemen as unknown[]).map(String)
      : [],
    aktif: body.aktif === undefined ? true : Boolean(body.aktif),
    diberikan_oleh: pengguna.id_karyawan,
  }

  // Constraint pengguna_peran_cakupan_cek: cakupan wajib untuk peran selain KARYAWAN/ADMINISTRATOR.
  const perluCakupan = peran !== 'KARYAWAN' && peran !== 'ADMINISTRATOR'
  if (perluCakupan && !payload.semua_departemen && payload.cakupan_divisi.length === 0 && payload.cakupan_departemen.length === 0) {
    kirimGalat(res, 'E-VAL-001', { field: ['semua_departemen', 'cakupan_divisi', 'cakupan_departemen'], peran })
    return
  }

  const { data: lamaData } = await supabase
    .from('pengguna_peran')
    .select(KOLOM)
    .eq('id_karyawan', idKaryawan)
    .eq('peran', peran)
    .maybeSingle()
  const lama = lamaData as Record<string, unknown> | null

  if (req.method === 'PATCH' && !lama) {
    kirimGalat(res, 'E-VAL-001', { id_karyawan: idKaryawan, peran }, 'Baris peran tidak ditemukan')
    return
  }

  const { error } =
    req.method === 'POST'
      ? await supabase.from('pengguna_peran').upsert(payload, { onConflict: 'id_karyawan,peran' })
      : await supabase.from('pengguna_peran').update(payload).eq('id_karyawan', idKaryawan).eq('peran', peran)

  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'AKSES',
      entitas: 'ID KARYAWAN',
      entitas_id: idKaryawan,
      aksi: 'UBAH_PERAN',
      nilai_sebelum: lama
        ? {
            peran: lama.peran,
            semua_departemen: lama.semua_departemen,
            cakupan_divisi: lama.cakupan_divisi,
            cakupan_departemen: lama.cakupan_departemen,
            aktif: lama.aktif,
          }
        : null,
      nilai_sesudah: {
        peran: payload.peran,
        semua_departemen: payload.semua_departemen,
        cakupan_divisi: payload.cakupan_divisi,
        cakupan_departemen: payload.cakupan_departemen,
        aktif: payload.aktif,
      },
      req,
    })
  } catch {
    // Gagal audit ⇒ batalkan perubahan (kompensasi; REST tanpa transaksi gabungan).
    if (lama) {
      await supabase
        .from('pengguna_peran')
        .update({
          semua_departemen: lama.semua_departemen,
          cakupan_divisi: lama.cakupan_divisi,
          cakupan_departemen: lama.cakupan_departemen,
          aktif: lama.aktif,
        })
        .eq('id_karyawan', idKaryawan)
        .eq('peran', peran)
    } else {
      await supabase.from('pengguna_peran').delete().eq('id_karyawan', idKaryawan).eq('peran', peran)
    }
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, { ok: true, id_karyawan: idKaryawan, peran })
}
