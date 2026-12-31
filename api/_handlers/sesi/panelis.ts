import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'

/**
 * POST /api/sesi/{id}/panelis — kelola panelis & kehadiran (BR-407, BR-410):
 * - `{ nik }` → tambah panelis (nama diambil dari master karyawan; ditolak bila sesi DITUTUP).
 * - `{ sesi_panelis_id, hadir }` → tandai kehadiran panelis.
 * Izin `sesi.kelola` (KOMITE/ADMINISTRATOR). Audit SESI/TAMBAH_PANELIS|KEHADIRAN.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'sesi.kelola')
  if (!pengguna) return
  const id = (kueri(req, 'id') ?? '').trim()
  if (!id) {
    kirimGalat(res, 'E-VAL-001', { field: 'id' })
    return
  }

  const supabase = db()
  const body = badan(req)
  const pelaku = { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran }
  const sesiPanelisId = typeof body.sesi_panelis_id === 'string' ? body.sesi_panelis_id.trim() : ''

  // --- Kehadiran panelis -----------------------------------------------------
  if (sesiPanelisId) {
    const { data: spData } = await supabase
      .from('sesi_panelis')
      .select('id, sesi_id, nik, nama, hadir')
      .eq('id', sesiPanelisId)
      .eq('sesi_id', id)
      .maybeSingle()
    const sp = spData as { id: string; nik: string; nama: string; hadir: boolean } | null
    if (!sp) {
      kirimGalat(res, 'E-VAL-001', { sesi_panelis_id: sesiPanelisId }, 'Panelis tidak terdaftar pada sesi ini')
      return
    }
    const hadir = body.hadir === true || String(body.hadir) === 'true'
    const { error } = await supabase.from('sesi_panelis').update({ hadir }).eq('id', sesiPanelisId)
    if (error) {
      kirimGalat(res, 'E-SRV-001', { pesan: error.message })
      return
    }
    try {
      await catatAudit({
        pelaku,
        modul: 'SESI',
        entitas: 'SESI PANELIS',
        entitas_id: sesiPanelisId,
        aksi: 'KEHADIRAN',
        nilai_sebelum: { hadir: sp.hadir },
        nilai_sesudah: { hadir, nik: sp.nik, sesi_id: id },
        req,
      })
    } catch {
      await supabase.from('sesi_panelis').update({ hadir: sp.hadir }).eq('id', sesiPanelisId)
      kirimGalat(res, 'E-AUDIT-001')
      return
    }
    kirimJson(res, 200, { ok: true, sesi_panelis_id: sesiPanelisId, nik: sp.nik, nama: sp.nama, hadir })
    return
  }

  // --- Tambah panelis --------------------------------------------------------
  const nik = String(body.nik ?? '').trim()
  if (!nik) {
    kirimGalat(res, 'E-VAL-001', { field: 'nik' })
    return
  }
  const { data: sesiData } = await supabase
    .from('sesi_penilaian')
    .select('id, ide_id, jenis, status')
    .eq('id', id)
    .maybeSingle()
  if (!sesiData) {
    kirimGalat(res, 'E-VAL-001', { sesi_id: id }, 'Sesi penilaian tidak ditemukan')
    return
  }
  if ((sesiData as { status: string }).status === 'DITUTUP') {
    kirimGalat(res, 'E-VAL-001', { sesi_id: id }, 'Sesi sudah DITUTUP — panelis tidak dapat ditambah')
    return
  }

  const { data: kData } = await supabase
    .from('master_karyawan')
    .select('id_karyawan, nama, aktif')
    .eq('id_karyawan', nik)
    .maybeSingle()
  const k = kData as { id_karyawan: string; nama: string; aktif: boolean } | null
  if (!k) {
    kirimGalat(res, 'E-VAL-001', { field: 'nik', nik }, 'NIK tidak ditemukan di master karyawan')
    return
  }
  if (k.aktif === false) {
    kirimGalat(res, 'E-VAL-001', { field: 'nik', nik }, 'Karyawan nonaktif tidak dapat menjadi panelis')
    return
  }

  const { data: sudah } = await supabase
    .from('sesi_panelis')
    .select('id')
    .eq('sesi_id', id)
    .eq('nik', nik)
    .maybeSingle()
  if (sudah) {
    kirimGalat(res, 'E-VAL-001', { field: 'nik', nik }, 'Panelis sudah terdaftar pada sesi ini')
    return
  }

  const { count } = await supabase
    .from('sesi_panelis')
    .select('id', { count: 'exact', head: true })
    .eq('sesi_id', id)
  const urutan = (count ?? 0) + 1

  const { data: baru, error } = await supabase
    .from('sesi_panelis')
    .insert({ sesi_id: id, nik, nama: k.nama, urutan })
    .select('id')
    .maybeSingle()
  if (error || !baru) {
    kirimGalat(res, 'E-SRV-001', { pesan: error?.message ?? 'gagal menambah panelis' })
    return
  }
  const spId = (baru as { id: string }).id

  try {
    await catatAudit({
      pelaku,
      modul: 'SESI',
      entitas: 'SESI PANELIS',
      entitas_id: spId,
      aksi: 'TAMBAH_PANELIS',
      nilai_sesudah: { sesi_id: id, nik, nama: k.nama, urutan },
      req,
    })
  } catch {
    await supabase.from('sesi_panelis').delete().eq('id', spId)
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 201, { ok: true, id: spId, nik, nama: k.nama, urutan })
}
