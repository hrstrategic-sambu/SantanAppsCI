import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { tahunSiklusSekarang } from '../../_lib/poin'
import { KOLOM_EKSPOR_16, checksumRekap, susunEkspor, type BarisRekapEkspor } from '../../_lib/rekap'

const KOLOM_BARIS =
  'urutan, nik, nama_lengkap, unit_usaha, divisi, departemen, peran, definisi_peran, kode_kpi, indikator_penilaian, definisi, nilai, bobot, target, score, data_pendukung'

/**
 * POST /api/rekap/ekspor — FR-REK-004 (PR-802, BR-707/BR-708)
 * Body { rekap_id?, tahun?, filter?: { unit?, divisi?, departemen? } }. Menyusun 16 kolom POJS
 * (tanpa STATUS/TOTAL NILAI/METODE/UOM/FORMULA/FINAL SCORE — BR-705), validasi pra-unduh
 * (`E-REK-001`), mencatat `ekspor_log` + audit `EKSPOR/EKSPOR_POJS`. Berkas .xlsx dibentuk klien
 * dari `header` + `rows` yang dikembalikan.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'rekap.kelola')
  if (!pengguna) return

  const body = badan(req)
  const tahun = Number(body.tahun ?? tahunSiklusSekarang()) || tahunSiklusSekarang()
  const rekapIdDiminta = typeof body.rekap_id === 'string' ? body.rekap_id.trim() : ''
  const filterMentah = (body.filter ?? {}) as Record<string, unknown>
  const filter = {
    unit: typeof filterMentah.unit === 'string' && filterMentah.unit.trim() ? filterMentah.unit.trim() : undefined,
    divisi: typeof filterMentah.divisi === 'string' && filterMentah.divisi.trim() ? filterMentah.divisi.trim() : undefined,
    departemen:
      typeof filterMentah.departemen === 'string' && filterMentah.departemen.trim()
        ? filterMentah.departemen.trim()
        : undefined,
  }

  const supabase = db()
  let rekap: { id: string; tahun_siklus: number; status: string } | null = null

  if (rekapIdDiminta) {
    const { data } = await supabase
      .from('rekap_proses')
      .select('id, tahun_siklus, status')
      .eq('id', rekapIdDiminta)
      .maybeSingle()
    rekap = (data as { id: string; tahun_siklus: number; status: string } | null) ?? null
  } else {
    const { data } = await supabase
      .from('rekap_proses')
      .select('id, tahun_siklus, status')
      .eq('tahun_siklus', tahun)
      .order('status', { ascending: false })
      .order('dihitung_pada', { ascending: false })
      .limit(1)
    rekap = ((data ?? []) as Array<{ id: string; tahun_siklus: number; status: string }>)[0] ?? null
  }

  if (!rekap) {
    kirimGalat(res, 'E-VAL-001', { tahun, rekap_id: rekapIdDiminta || undefined }, 'Rekap belum dihitung untuk tahun ini')
    return
  }

  const dasar = supabase.from('rekap_baris').select(KOLOM_BARIS).eq('rekap_id', rekap.id)
  type Kueri = typeof dasar
  let q: Kueri = dasar
  if (filter.unit) q = q.eq('unit_usaha', filter.unit) as Kueri
  if (filter.divisi) q = q.eq('divisi', filter.divisi) as Kueri
  if (filter.departemen) q = q.eq('departemen', filter.departemen) as Kueri

  const { data: barisData, error } = await q.order('urutan', { ascending: true }).limit(5000)
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  const baris = (barisData ?? []) as unknown as BarisRekapEkspor[]
  if (baris.length === 0) {
    kirimGalat(res, 'E-VAL-001', { rekap_id: rekap.id, filter }, 'Tidak ada baris rekap sesuai filter')
    return
  }

  const { rows, galat } = susunEkspor(baris)
  if (galat) {
    kirimGalat(res, 'E-REK-001', { nik: galat.nik, nama: galat.nama }, 'ID KARYAWAN duplikat dengan nama berbeda')
    return
  }

  const checksum = checksumRekap(rows)
  const namaBerkas = `ekspor-pojs-${rekap.tahun_siklus}-${rekap.id.slice(0, 8)}.xlsx`
  const catatan = `mode=UNDUH_EXCEL; kolom internal tidak diekspor (BR-705); status rekap=${rekap.status}`

  const { data: logData, error: errLog } = await supabase
    .from('ekspor_log')
    .insert({
      rekap_id: rekap.id,
      tahun_siklus: rekap.tahun_siklus,
      mode: 'UNDUH_EXCEL',
      nama_berkas: namaBerkas,
      jumlah_baris: rows.length,
      checksum,
      filter: filter as object,
      oleh: pengguna.id_karyawan,
      catatan,
    })
    .select('id')
    .maybeSingle()
  if (errLog || !logData) {
    kirimGalat(res, 'E-SRV-001', { pesan: errLog?.message ?? 'gagal mencatat log ekspor' })
    return
  }
  const eksporId = (logData as { id: string }).id

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'EKSPOR',
      entitas: 'REKAP',
      entitas_id: rekap.id,
      aksi: 'EKSPOR_POJS',
      nilai_sesudah: {
        ekspor_id: eksporId,
        nama_berkas: namaBerkas,
        jumlah_baris: rows.length,
        checksum,
        filter,
        tahun_siklus: rekap.tahun_siklus,
      },
      req,
    })
  } catch {
    kirimGalat(res, 'E-AUDIT-001', { ekspor_id: eksporId, catatan: 'Log ekspor tercatat; audit gagal.' })
    return
  }

  kirimJson(res, 200, {
    ok: true,
    ekspor_id: eksporId,
    rekap_id: rekap.id,
    tahun_siklus: rekap.tahun_siklus,
    status_rekap: rekap.status,
    nama_berkas: namaBerkas,
    header: KOLOM_EKSPOR_16,
    rows,
    jumlah_baris: rows.length,
    checksum,
  })
}
