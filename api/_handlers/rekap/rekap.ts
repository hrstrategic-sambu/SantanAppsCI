import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { tahunSiklusSekarang } from '../../_lib/poin'

const KOLOM_BARIS =
  'id, urutan, nik, nama_lengkap, unit_usaha, divisi, departemen, peran, definisi_peran, kode_kpi, indikator_penilaian, definisi, metode_pengukuran, nilai, bobot, target, uom, score, formula_score, total_nilai, status_internal, data_pendukung'

/**
 * GET /api/rekap[?tahun=] — daftar proses rekap (FR-REK-003, PR-801);
 * GET /api/rekap?rekap_id=… — baris rekap (maks 5000) untuk tampilan/ekspor.
 * Izin `rekap.kelola` (KOMITE/ADMINISTRATOR).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'rekap.kelola')
  if (!pengguna) return

  const supabase = db()
  const rekapId = (kueri(req, 'rekap_id') ?? '').trim()

  if (rekapId) {
    const { data: proses, error: errProses } = await supabase
      .from('rekap_proses')
      .select('id, tahun_siklus, status, jumlah_karyawan, jumlah_baris, checksum, dihitung_oleh, dihitung_pada, difinalkan_oleh, difinalkan_pada, catatan')
      .eq('id', rekapId)
      .maybeSingle()
    if (errProses) {
      kirimGalat(res, 'E-SRV-001', { pesan: errProses.message })
      return
    }
    if (!proses) {
      kirimGalat(res, 'E-VAL-001', { rekap_id: rekapId }, 'Rekap tidak ditemukan')
      return
    }
    const { data: baris, error } = await supabase
      .from('rekap_baris')
      .select(KOLOM_BARIS)
      .eq('rekap_id', rekapId)
      .order('urutan', { ascending: true })
      .limit(5000)
    if (error) {
      kirimGalat(res, 'E-SRV-001', { pesan: error.message })
      return
    }
    kirimJson(res, 200, { proses, baris: baris ?? [], jumlah_baris_ditampilkan: (baris ?? []).length })
    return
  }

  const tahun = Number(kueri(req, 'tahun') ?? tahunSiklusSekarang()) || tahunSiklusSekarang()
  const { data, error } = await supabase
    .from('rekap_proses')
    .select('id, tahun_siklus, status, jumlah_karyawan, jumlah_baris, checksum, dihitung_oleh, dihitung_pada, difinalkan_oleh, difinalkan_pada, catatan')
    .eq('tahun_siklus', tahun)
    .order('dihitung_pada', { ascending: false })
    .limit(20)

  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }
  kirimJson(res, 200, { tahun, daftar: data ?? [] })
}
