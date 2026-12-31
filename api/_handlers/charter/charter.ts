import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { tanggalIsoValid } from '../../_lib/charter'

interface IdeCharter {
  id: string
  idea_code: string
  departemen: string
  kategori_project: string | null
}

/**
 * /api/charter/{idea_code} — FR-CHT-001 (PR-501)
 * GET  → charter + 5 pilar kriteria + daftar presentasi.
 * POST → buat/perbarui Project Charter (wajib untuk QCC/QCP, BR-401; kolom wajib kosong ⇒
 *        `E-CHT-001`; versi naik saat revisi; audit CHARTER/BUAT|UBAH).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'POST') {
    tolakMetode(res, ['GET', 'POST'])
    return
  }

  const pengguna = await wajibIzin(req, res, req.method === 'GET' ? 'charter.baca' : 'charter.kelola')
  if (!pengguna) return

  const ideaCode = kueri(req, 'idea_code')
  if (!ideaCode) {
    kirimGalat(res, 'E-VAL-001', { field: 'idea_code' })
    return
  }

  const supabase = db()
  const { data: ideData } = await supabase
    .from('ide')
    .select('id, idea_code, departemen, kategori_project')
    .eq('idea_code', ideaCode)
    .maybeSingle()
  const ide = ideData as IdeCharter | null
  if (!ide) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
    return
  }
  if (!pengguna.cakupan.semua_departemen && !pengguna.cakupan.departemen.includes(ide.departemen)) {
    kirimGalat(res, 'E-RBAC-001', { departemen: ide.departemen })
    return
  }

  if (req.method === 'GET') {
    const [charter, kriteria, presentasi] = await Promise.all([
      supabase.from('charter').select('*').eq('ide_id', ide.id).maybeSingle(),
      supabase
        .from('master_kriteria_charter')
        .select('kode, nama, bobot, urutan')
        .eq('aktif', true)
        .order('urutan', { ascending: true }),
      supabase
        .from('charter_presentasi')
        .select(
          'presentasi_ke, tanggal_presentasi, total_skor, status_skor, keputusan, catatan, diputuskan_oleh, diputuskan_pada',
        )
        .eq('ide_id', ide.id)
        .order('presentasi_ke', { ascending: false }),
    ])
    kirimJson(res, 200, {
      idea_code: ide.idea_code,
      kategori_project: ide.kategori_project,
      charter_wajib: ide.kategori_project === 'QCC' || ide.kategori_project === 'QCP',
      charter: charter.data ?? null,
      kriteria: kriteria.data ?? [],
      presentasi: presentasi.data ?? [],
    })
    return
  }

  // ---------- POST: buat / perbarui charter ----------
  const body = badan(req)
  const teks = (kunci: string): string => (typeof body[kunci] === 'string' ? (body[kunci] as string).trim() : '')

  const isi = {
    business_case: teks('business_case'),
    peluang_masalah: teks('peluang_masalah'),
    goal_statement: teks('goal_statement'),
    project_scope: teks('project_scope'),
  }
  const kosong = (Object.keys(isi) as Array<keyof typeof isi>).filter((k) => !isi[k])
  const targetSelesai = tanggalIsoValid(body.target_selesai)
  if (kosong.length > 0 || !targetSelesai) {
    kirimGalat(res, 'E-CHT-001', {
      field: [...kosong, ...(targetSelesai ? [] : ['target_selesai'])],
      format_tanggal: 'YYYY-MM-DD',
    })
    return
  }
  const targetMulaiMentah = body.target_mulai
  const targetMulai =
    targetMulaiMentah === undefined || targetMulaiMentah === null || targetMulaiMentah === ''
      ? null
      : tanggalIsoValid(targetMulaiMentah)
  if (targetMulaiMentah && !targetMulai) {
    kirimGalat(res, 'E-CHT-001', { field: ['target_mulai'], format_tanggal: 'YYYY-MM-DD' })
    return
  }
  if (targetMulai && targetMulai > targetSelesai) {
    kirimGalat(res, 'E-VAL-001', { field: 'target_mulai', pesan: 'Target mulai harus sebelum/sama dengan target selesai' })
    return
  }

  const payload = {
    ...isi,
    target_selesai: targetSelesai,
    target_mulai: targetMulai,
    milestone: teks('milestone') || null,
    link_presentasi: teks('link_presentasi') || null,
  }

  const { data: lamaData } = await supabase.from('charter').select('*').eq('ide_id', ide.id).maybeSingle()
  const lama = lamaData as (Record<string, unknown> & { id: string; versi: number }) | null
  const pelaku = { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran }

  if (lama) {
    const { error } = await supabase.from('charter').update({ ...payload, versi: lama.versi + 1 }).eq('id', lama.id)
    if (error) {
      kirimGalat(res, 'E-SRV-001', { pesan: error.message })
      return
    }
    try {
      await catatAudit({
        pelaku,
        modul: 'CHARTER',
        entitas: 'IDEA CODE',
        entitas_id: ide.idea_code,
        aksi: 'UBAH',
        nilai_sebelum: {
          versi: lama.versi,
          target_selesai: lama.target_selesai,
          goal_statement: lama.goal_statement,
          project_scope: lama.project_scope,
        },
        nilai_sesudah: { versi: lama.versi + 1, ...payload },
        req,
      })
    } catch {
      await supabase
        .from('charter')
        .update({
          business_case: lama.business_case,
          peluang_masalah: lama.peluang_masalah,
          goal_statement: lama.goal_statement,
          project_scope: lama.project_scope,
          target_selesai: lama.target_selesai,
          target_mulai: lama.target_mulai,
          milestone: lama.milestone,
          link_presentasi: lama.link_presentasi,
          versi: lama.versi,
        })
        .eq('id', lama.id)
      kirimGalat(res, 'E-AUDIT-001')
      return
    }
    kirimJson(res, 200, { ok: true, aksi: 'UBAH', versi: lama.versi + 1 })
    return
  }

  const { data: baru, error: errBaru } = await supabase
    .from('charter')
    .insert({ ide_id: ide.id, ...payload, versi: 1, dibuat_oleh: pengguna.id_karyawan })
    .select('id')
    .maybeSingle()
  if (errBaru || !baru) {
    kirimGalat(res, 'E-SRV-001', { pesan: errBaru?.message ?? 'gagal menyimpan charter' })
    return
  }
  try {
    await catatAudit({
      pelaku,
      modul: 'CHARTER',
      entitas: 'IDEA CODE',
      entitas_id: ide.idea_code,
      aksi: 'BUAT',
      nilai_sesudah: { versi: 1, ...payload },
      req,
    })
  } catch {
    await supabase.from('charter').delete().eq('id', (baru as { id: string }).id)
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 201, { ok: true, aksi: 'BUAT', versi: 1 })
}
