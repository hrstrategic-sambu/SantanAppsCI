import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { hitungGerbangTim, umurAntrean } from '../../_lib/implementasi'

/**
 * GET /api/implementasi/{idea_code} — detail proyek untuk papan & panel samping:
 * ide + target + tim + gerbang tim + riwayat status + penilaian + charter + presentasi
 * terakhir + Lesson Learned. Cakupan departemen diterapkan (FR-RBAC-002).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'implementasi.baca')
  if (!pengguna) return

  const ideaCode = kueri(req, 'idea_code')
  if (!ideaCode) {
    kirimGalat(res, 'E-VAL-001', { field: 'idea_code' })
    return
  }

  const supabase = db()
  const { data: ideData, error: errIde } = await supabase
    .from('ide')
    .select('*')
    .eq('idea_code', ideaCode)
    .maybeSingle()

  const ide = ideData as (Record<string, unknown> & { id: string; departemen: string; kategori_project: string | null; status: string | null; antrean_sejak: string | null }) | null
  if (errIde) {
    kirimGalat(res, 'E-SRV-001', { pesan: errIde.message })
    return
  }
  if (!ide) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
    return
  }
  if (!pengguna.cakupan.semua_departemen && !pengguna.cakupan.departemen.includes(ide.departemen)) {
    kirimGalat(res, 'E-RBAC-001', { aksi: 'implementasi.baca', departemen: ide.departemen })
    return
  }

  const [target, tim, riwayat, penilaian, charter, presentasi, pelajaran] = await Promise.all([
    supabase.from('ide_target').select('aspek, target').eq('ide_id', ide.id),
    supabase.from('ide_tim').select('id, peran_tim, nik, nama, departemen, ditambahkan_pada').eq('ide_id', ide.id).order('peran_tim'),
    supabase
      .from('ide_riwayat_status')
      .select('id, tanggal, dari, ke, catatan, oleh_id, oleh_nama, kendala')
      .eq('ide_id', ide.id)
      .order('tanggal', { ascending: false })
      .limit(50),
    supabase
      .from('ide_penilaian')
      .select('hasil_tahap_1, nilai, status_rekomendasi, reviewer_nama, tanggal_dinilai')
      .eq('ide_id', ide.id)
      .maybeSingle(),
    supabase.from('charter').select('id, versi, target_mulai, target_selesai, dibuat_pada, diperbarui_pada').eq('ide_id', ide.id).maybeSingle(),
    supabase
      .from('charter_presentasi')
      .select('presentasi_ke, tanggal_presentasi, total_skor, status_skor, keputusan, catatan, diputuskan_pada')
      .eq('ide_id', ide.id)
      .order('presentasi_ke', { ascending: false })
      .limit(5),
    supabase
      .from('ide_lessons_learned')
      .select('penyebab, uraian_kejadian, pelajaran, rekomendasi, link_dokumen, dicatat_pada')
      .eq('ide_id', ide.id)
      .maybeSingle(),
  ])

  const barisTim = (tim.data ?? []) as Array<{ peran_tim: string }>
  const gerbang = hitungGerbangTim(ide.kategori_project, barisTim)
  const daftarPresentasi = (presentasi.data ?? []) as Array<{ presentasi_ke: number; keputusan: string | null }>
  const keputusanTerakhir = daftarPresentasi[0]?.keputusan ?? null

  kirimJson(res, 200, {
    ide: { ...ide, umur_antrean: umurAntrean(ide.antrean_sejak, ide.status) },
    target: target.data ?? [],
    tim: tim.data ?? [],
    gerbang_tim: gerbang,
    persetujuan_panelis: {
      diperlukan: ide.kategori_project === 'QCC' || ide.kategori_project === 'QCP',
      keputusan_terakhir: keputusanTerakhir,
      disetujui: keputusanTerakhir === 'DISETUJUI',
    },
    riwayat: riwayat.data ?? [],
    penilaian: penilaian.data ?? null,
    charter: charter.data ?? null,
    presentasi: daftarPresentasi,
    lessons_learned: pelajaran.data ?? null,
  })
}
