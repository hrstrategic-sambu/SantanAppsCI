import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'

/**
 * GET /api/ide/{idea_code}/rincian — data pendukung layar Penilaian Ideation (PR-303):
 * identitas ide + target + kriteria gugur aktif + kriteria skor aktif + penilaian yang sudah ada
 * (untuk prefill penilaian ulang, BR-308). Izin `ide.nilai` + cakupan departemen.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'ide.nilai')
  if (!pengguna) return

  const ideaCode = kueri(req, 'idea_code')
  if (!ideaCode) {
    kirimGalat(res, 'E-VAL-001', { field: 'idea_code' })
    return
  }

  const supabase = db()
  const { data: ideData } = await supabase
    .from('ide')
    .select(
      'id, idea_code, judul, scope_area, deskripsi_kondisi, dampak_masalah, penyebab_akar_masalah, usulan_perbaikan, perkiraan_biaya, nik, nama_pengusul, unit_usaha, divisi, departemen, tahun_siklus, kategori_project, status, dikirim_pada, diperbarui_pada',
    )
    .eq('idea_code', ideaCode)
    .maybeSingle()
  const ide = ideData as (Record<string, unknown> & { id: string; departemen: string }) | null
  if (!ide) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
    return
  }
  if (!pengguna.cakupan.semua_departemen && !pengguna.cakupan.departemen.includes(ide.departemen)) {
    kirimGalat(res, 'E-RBAC-001', { aksi: 'ide.nilai', departemen: ide.departemen })
    return
  }

  const [target, gugur, skor, penilaian, dokumentasi] = await Promise.all([
    supabase.from('ide_target').select('aspek, target').eq('ide_id', ide.id),
    supabase.from('master_kriteria_gugur').select('kode, urutan, nama').eq('aktif', true).order('urutan'),
    supabase.from('master_kriteria_skor').select('kode, urutan, nama, bobot').eq('aktif', true).order('urutan'),
    supabase
      .from('ide_penilaian')
      .select(
        'id, hasil_tahap_1, skor_problem_definition, skor_impact_scope, skor_roi, nilai, status_rekomendasi, catatan_problem_definition, catatan_impact_scope, catatan_roi, reviewer_id, reviewer_nama, tanggal_dinilai',
      )
      .eq('ide_id', ide.id)
      .maybeSingle(),
    supabase.from('ide_dokumentasi').select('nama_berkas').eq('ide_id', ide.id).order('diunggah_pada'),
  ])

  let gate: Array<{ kriteria_kode: string; jawaban: boolean; catatan: string | null }> = []
  const pen = penilaian.data as { id: string } | null
  if (pen) {
    const { data: barisGate } = await supabase
      .from('ide_penilaian_gate')
      .select('kriteria_kode, jawaban, catatan')
      .eq('penilaian_id', pen.id)
    gate = (barisGate ?? []) as Array<{ kriteria_kode: string; jawaban: boolean; catatan: string | null }>
  }

  kirimJson(res, 200, {
    ide,
    target: target.data ?? [],
    kriteria_gugur: gugur.data ?? [],
    kriteria_skor: skor.data ?? [],
    penilaian: penilaian.data ?? null,
    gate,
    dokumentasi: ((dokumentasi.data ?? []) as Array<{ nama_berkas: string }>).map((d) => d.nama_berkas),
  })
}
