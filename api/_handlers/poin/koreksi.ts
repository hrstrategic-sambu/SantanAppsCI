import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { TAHAP_POIN, tahunSiklusSekarang, validasiPoinKoreksi } from '../../_lib/poin'

/**
 * POST /api/poin/koreksi — FR-POIN-008 (koreksi manual, BR-601)
 * Body: { nik, poin (± ≠ 0), alasan (wajib), tahap?, id_mutasi_asal? }.
 * Menambah baris `buku_poin` jenis KOREKSI (baris lama tidak diubah — append-only).
 * Izin `poin.koreksi` (KOMITE). Audit POIN/KOREKSI.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'poin.koreksi')
  if (!pengguna) return

  const body = badan(req)
  const nik = typeof body.nik === 'string' ? body.nik.trim() : ''
  const alasan = typeof body.alasan === 'string' ? body.alasan.trim() : ''
  const tahap = (String(body.tahap ?? 'HASIL').toUpperCase() || 'HASIL')

  if (!nik) {
    kirimGalat(res, 'E-VAL-001', { field: 'nik' })
    return
  }
  if (!alasan) {
    kirimGalat(res, 'E-VAL-001', { field: 'alasan', pesan: 'Alasan wajib untuk baris KOREKSI (BR-601)' })
    return
  }
  if (!TAHAP_POIN.includes(tahap)) {
    kirimGalat(res, 'E-VAL-001', { field: 'tahap', sah: TAHAP_POIN })
    return
  }
  const { poin, galat: galatPoin } = validasiPoinKoreksi(body.poin)
  if (galatPoin || poin === null) {
    kirimGalat(res, 'E-VAL-001', { field: 'poin', pesan: galatPoin })
    return
  }

  const supabase = db()
  const { data: karyawanData } = await supabase
    .from('master_karyawan')
    .select('id_karyawan, nama, departemen')
    .eq('id_karyawan', nik)
    .maybeSingle()
  const k = karyawanData as { id_karyawan: string; nama: string; departemen: string } | null
  if (!k) {
    kirimGalat(res, 'E-VAL-001', { field: 'nik', nik }, 'NIK tidak ditemukan pada master karyawan')
    return
  }

  const idAsal = typeof body.id_mutasi_asal === 'string' && body.id_mutasi_asal.trim() ? body.id_mutasi_asal.trim() : null
  if (idAsal) {
    const { data: asal } = await supabase.from('buku_poin').select('id, nik').eq('id', idAsal).maybeSingle()
    const barisAsal = asal as { id: string; nik: string } | null
    if (!barisAsal || barisAsal.nik !== nik) {
      kirimGalat(res, 'E-VAL-001', { field: 'id_mutasi_asal' }, 'Baris asal tidak ditemukan atau milik NIK lain')
      return
    }
  }

  const tahun = tahunSiklusSekarang()
  const { data: baru, error } = await supabase
    .from('buku_poin')
    .insert({
      nik: k.id_karyawan,
      nama: k.nama,
      dept: k.departemen,
      jenis: 'KOREKSI',
      sumber: 'KOREKSI_MANUAL',
      peran: null,
      poin,
      keterangan: alasan,
      dicatat_oleh: pengguna.id_karyawan,
      tahap,
      ide_id: null,
      tahun_siklus: tahun,
      id_mutasi_asal: idAsal,
    })
    .select('id')
    .maybeSingle()

  if (error || !baru) {
    kirimGalat(res, 'E-SRV-001', { pesan: error?.message ?? 'gagal mencatat koreksi' })
    return
  }
  const idBaru = (baru as { id: string }).id

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'POIN',
      entitas: 'ID KARYAWAN',
      entitas_id: k.id_karyawan,
      aksi: 'KOREKSI',
      nilai_sesudah: { id_mutasi: idBaru, poin, tahap, keterangan: alasan, id_mutasi_asal: idAsal, tahun_siklus: tahun },
      alasan,
      req,
    })
  } catch {
    kirimGalat(res, 'E-AUDIT-001', {
      id_mutasi: idBaru,
      catatan: 'Baris KOREKSI append-only sudah tercatat; catat audit manual (BR-601).',
    })
    return
  }

  kirimJson(res, 201, { ok: true, id_mutasi: idBaru, nik: k.id_karyawan, poin, tahap, tahun_siklus: tahun })
}
