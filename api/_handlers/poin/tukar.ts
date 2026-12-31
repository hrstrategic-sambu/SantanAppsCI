import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, badan, tolakMetode } from '../../_lib/http'
import { wajibSesi } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { nomorPenukaran, tahunSiklusSekarang } from '../../_lib/poin'

interface BarisHadiah {
  id: string
  kode: string
  nama: string
  poin: number
  stok: number
  batas_per_orang_tahun: number | null
  aktif: boolean
}

/**
 * POST /api/poin/tukar — FR-POIN-007 (PR-705, BR-609/BR-610)
 * Body: { kode } atau { hadiah_id }. Pemeriksaan: hadiah aktif & stok > 0, batas per orang per
 * tahun, saldo cukup (v_saldo_poin). Baris `penukaran_hadiah` dibuat `DIAJUKAN` → poin DITAHAN.
 * Audit POIN/TUKAR_HADIAH.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibSesi(req, res)
  if (!pengguna) return

  const body = badan(req)
  const kode = typeof body.kode === 'string' ? body.kode.trim().toUpperCase() : ''
  const hadiahId = typeof body.hadiah_id === 'string' ? body.hadiah_id.trim() : ''
  if (!kode && !hadiahId) {
    kirimGalat(res, 'E-VAL-001', { field: ['kode', 'hadiah_id'] })
    return
  }

  const supabase = db()
  const { data: hadiahData } = await supabase
    .from('katalog_hadiah')
    .select('id, kode, nama, poin, stok, batas_per_orang_tahun, aktif')
    .eq(kode ? 'kode' : 'id', kode || hadiahId)
    .maybeSingle()
  const hadiah = hadiahData as BarisHadiah | null
  if (!hadiah || !hadiah.aktif) {
    kirimGalat(res, 'E-VAL-001', { kode, hadiah_id: hadiahId }, 'Hadiah tidak ditemukan atau tidak aktif')
    return
  }
  if (Number(hadiah.stok) <= 0) {
    kirimGalat(res, 'E-VAL-001', { field: 'stok', hadiah: hadiah.kode }, 'Stok hadiah habis')
    return
  }

  const tahun = tahunSiklusSekarang()

  if (hadiah.batas_per_orang_tahun !== null) {
    const { count } = await supabase
      .from('penukaran_hadiah')
      .select('id', { count: 'exact' })
      .eq('nik', pengguna.id_karyawan)
      .eq('hadiah_id', hadiah.id)
      .eq('tahun_siklus', tahun)
      .in('status', ['DIAJUKAN', 'SIAP_DIAMBIL', 'DISERAHKAN'])
    if ((count ?? 0) >= Number(hadiah.batas_per_orang_tahun)) {
      kirimGalat(res, 'E-VAL-001', {
        field: 'batas_per_orang_tahun',
        batas: hadiah.batas_per_orang_tahun,
        sudah: count ?? 0,
        tahun,
      }, 'Batas penukaran hadiah ini per orang per tahun tercapai')
      return
    }
  }

  const { data: saldoData } = await supabase
    .from('v_saldo_poin')
    .select('saldo')
    .eq('nik', pengguna.id_karyawan)
    .maybeSingle()
  const saldo = Number((saldoData as { saldo: number } | null)?.saldo ?? 0)
  if (saldo < Number(hadiah.poin)) {
    kirimGalat(res, 'E-VAL-001', { field: 'saldo', saldo, dibutuhkan: hadiah.poin }, 'Saldo poin tidak mencukupi')
    return
  }

  const nomor = nomorPenukaran(tahun)
  const { data: baru, error } = await supabase
    .from('penukaran_hadiah')
    .insert({
      nomor,
      nik: pengguna.id_karyawan,
      nama: pengguna.nama,
      dept: pengguna.departemen,
      hadiah_id: hadiah.id,
      poin: hadiah.poin,
      status: 'DIAJUKAN',
      tahun_siklus: tahun,
    })
    .select('id')
    .maybeSingle()

  if (error || !baru) {
    kirimGalat(res, 'E-SRV-001', { pesan: error?.message ?? 'gagal membuat penukaran' })
    return
  }
  const idPenukaran = (baru as { id: string }).id

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'POIN',
      entitas: 'PENUKARAN',
      entitas_id: nomor,
      aksi: 'AJUKAN_TUKAR',
      nilai_sesudah: { hadiah: hadiah.kode, poin: hadiah.poin, status: 'DIAJUKAN', tahun_siklus: tahun },
      req,
    })
  } catch {
    await supabase.from('penukaran_hadiah').delete().eq('id', idPenukaran)
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 201, {
    ok: true,
    nomor,
    id: idPenukaran,
    status: 'DIAJUKAN',
    poin: hadiah.poin,
    hadiah: { kode: hadiah.kode, nama: hadiah.nama },
    saldo_sebelum: saldo,
    saldo_setelah: saldo - Number(hadiah.poin),
  })
}
