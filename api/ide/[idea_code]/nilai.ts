import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { bacaJawabanGate, hitungNilai, pilihRekomendasi, ringkasAmbang, skorValid } from '../../_lib/ideNilai'

const KATEGORI_SAH = ['SS', 'QCC', 'QCP']

interface BarisIde {
  id: string
  idea_code: string
  departemen: string
  status: string | null
  kategori_project: string | null
  antrean_sejak: string | null
}

/**
 * POST /api/ide/{idea_code}/nilai — FR-IDE-005 (PR-303)
 * Gate (BR-304) → skoring 3 aspek 1–5 (30/30/40, BR-305) → NILAI + rekomendasi dari ambang
 * `pengaturan_sistem` (BR-306) → kategori wajib bila ≥ 65 (BR-307) → auto-antrean (BR-309).
 * Penilaian ulang menimpa baris yang sama (BR-308); riwayat di audit_trail.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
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
    .select('id, idea_code, departemen, status, kategori_project, antrean_sejak')
    .eq('idea_code', ideaCode)
    .maybeSingle()
  const ide = ideData as BarisIde | null
  if (!ide) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
    return
  }
  if (!pengguna.cakupan.semua_departemen && !pengguna.cakupan.departemen.includes(ide.departemen)) {
    kirimGalat(res, 'E-RBAC-001', { aksi: 'ide.nilai', departemen: ide.departemen })
    return
  }

  const { data: kriteriaData } = await supabase
    .from('master_kriteria_gugur')
    .select('kode, nama')
    .eq('aktif', true)
    .order('urutan', { ascending: true })
  const kriteria = (kriteriaData ?? []) as { kode: string; nama: string }[]

  const body = badan(req)
  const jawaban = bacaJawabanGate(body.gate)
  const belum = kriteria.filter((k) => !jawaban.has(k.kode)).map((k) => k.kode)
  if (belum.length > 0) {
    kirimGalat(res, 'E-VAL-001', { field: 'gate', kriteria_belum_dijawab: belum })
    return
  }

  const gugur = kriteria.some((k) => jawaban.get(k.kode)?.jawaban === true)
  const hasilTahap1 = gugur ? 'GUGUR' : 'LOLOS'

  const { data: setData } = await supabase
    .from('pengaturan_sistem')
    .select('kunci, nilai')
    .in('kunci', ['ideation.ambang_direkomendasikan', 'ideation.ambang_perlu_revisi', 'ideation.ambang_masuk_antrean'])
  const { tDirekomendasi, tPerluRevisi, tAntrean } = ringkasAmbang(setData as Array<{ kunci: string; nilai: unknown }>)

  let s1: number | null = null
  let s2: number | null = null
  let s3: number | null = null
  let nilai: number | null = null
  let rekomendasi: 'DIREKOMENDASIKAN' | 'PERLU_REVISI_PEMATANGAN' | 'TIDAK_DIREKOMENDASIKAN' = 'TIDAK_DIREKOMENDASIKAN'

  const skor = (body.skor ?? {}) as Record<string, unknown>
  if (!gugur) {
    s1 = skorValid(skor.problem_definition)
    s2 = skorValid(skor.impact_scope)
    s3 = skorValid(skor.roi)
    if (s1 === null || s2 === null || s3 === null) {
      kirimGalat(res, 'E-VAL-001', { field: 'skor', aspek: ['problem_definition', 'impact_scope', 'roi'], rentang: '1–5' })
      return
    }
    nilai = hitungNilai(s1, s2, s3)
    rekomendasi = pilihRekomendasi(nilai, tDirekomendasi, tPerluRevisi)
  }

  const kategoriMentah = String(body.kategori_project ?? '').toUpperCase()
  const kategori = KATEGORI_SAH.includes(kategoriMentah) ? kategoriMentah : null
  if (nilai !== null && nilai >= tPerluRevisi && !kategori) {
    kirimGalat(res, 'E-VAL-001', { field: 'kategori_project', wajib_bila: `NILAI ≥ ${tPerluRevisi}`, sah: KATEGORI_SAH })
    return
  }

  const { data: lamaData } = await supabase
    .from('ide_penilaian')
    .select('id, hasil_tahap_1, nilai, status_rekomendasi')
    .eq('ide_id', ide.id)
    .maybeSingle()
  const lama = lamaData as { id: string; hasil_tahap_1: string; nilai: number | null; status_rekomendasi: string } | null

  const { data: penilaianData, error: errPenilaian } = await supabase
    .from('ide_penilaian')
    .upsert(
      {
        ide_id: ide.id,
        hasil_tahap_1: hasilTahap1,
        skor_problem_definition: s1,
        skor_impact_scope: s2,
        skor_roi: s3,
        nilai,
        status_rekomendasi: rekomendasi,
        catatan_problem_definition: typeof skor.catatan_problem_definition === 'string' ? skor.catatan_problem_definition : null,
        catatan_impact_scope: typeof skor.catatan_impact_scope === 'string' ? skor.catatan_impact_scope : null,
        catatan_roi: typeof skor.catatan_roi === 'string' ? skor.catatan_roi : null,
        reviewer_id: pengguna.id_karyawan,
        reviewer_nama: pengguna.nama,
        tanggal_dinilai: new Date().toISOString(),
      },
      { onConflict: 'ide_id' },
    )
    .select('id')
    .maybeSingle()

  if (errPenilaian || !penilaianData) {
    kirimGalat(res, 'E-SRV-001', { pesan: errPenilaian?.message ?? 'gagal menyimpan penilaian' })
    return
  }
  const penilaianId = (penilaianData as { id: string }).id

  await supabase.from('ide_penilaian_gate').delete().eq('penilaian_id', penilaianId)
  const { error: errGate } = await supabase.from('ide_penilaian_gate').insert(
    kriteria.map((k) => ({
      penilaian_id: penilaianId,
      kriteria_kode: k.kode,
      jawaban: jawaban.get(k.kode)?.jawaban ?? false,
      catatan: jawaban.get(k.kode)?.catatan ?? null,
    })),
  )
  if (errGate) {
    kirimGalat(res, 'E-SRV-001', { pesan: errGate.message })
    return
  }

  const keAntrean = nilai !== null && nilai >= tAntrean && ide.status === null
  const perubahanIde: Record<string, unknown> = {
    kategori_project: kategori,
    diperbarui_oleh: pengguna.id_karyawan,
  }
  if (keAntrean) {
    perubahanIde.status = 'ANTRIAN'
    perubahanIde.antrean_sejak = ide.antrean_sejak ?? new Date().toISOString()
  }
  const { error: errIde } = await supabase.from('ide').update(perubahanIde).eq('id', ide.id)
  if (errIde) {
    kirimGalat(res, 'E-SRV-001', { pesan: errIde.message })
    return
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'PENILAIAN_IDEATION',
      entitas: 'IDEA CODE',
      entitas_id: ide.idea_code,
      aksi: 'NILAI',
      nilai_sebelum: lama
        ? {
            hasil_tahap_1: lama.hasil_tahap_1,
            nilai: lama.nilai,
            status_rekomendasi: lama.status_rekomendasi,
            kategori_project: ide.kategori_project,
          }
        : null,
      nilai_sesudah: {
        hasil_tahap_1: hasilTahap1,
        skor: { problem_definition: s1, impact_scope: s2, roi: s3 },
        nilai,
        status_rekomendasi: rekomendasi,
        kategori_project: kategori,
        status_tindak_lanjut: keAntrean ? 'ANTRIAN' : ide.status,
        gate: kriteria.map((k) => ({ kode: k.kode, jawaban: jawaban.get(k.kode)?.jawaban ?? false })),
      },
      req,
    })
  } catch {
    // FR-AUDIT-001: gagal audit ⇒ batalkan perubahan (kompensasi).
    await supabase.from('ide_penilaian').delete().eq('id', penilaianId)
    await supabase
      .from('ide')
      .update({ kategori_project: ide.kategori_project, status: ide.status, antrean_sejak: ide.antrean_sejak })
      .eq('id', ide.id)
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  if (keAntrean) {
    await supabase.from('ide_riwayat_status').insert({
      ide_id: ide.id,
      dari: null,
      ke: 'ANTRIAN',
      catatan: `Otomatis: NILAI ${nilai} ≥ ambang antrean ${tAntrean} (BR-309)`,
      oleh_id: 'SISTEM',
      oleh_nama: 'SISTEM',
    })
  }

  kirimJson(res, 200, {
    ok: true,
    idea_code: ide.idea_code,
    hasil_tahap_1: hasilTahap1,
    skor: { problem_definition: s1, impact_scope: s2, roi: s3 },
    nilai,
    status_rekomendasi: rekomendasi,
    kategori_project: kategori,
    status_tindak_lanjut: keAntrean ? 'ANTRIAN' : ide.status,
  })
}
