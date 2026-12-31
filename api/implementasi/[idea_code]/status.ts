import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import {
  daftarTransisi,
  hitungGerbangTim,
  KENDALA_SAH,
  PENYEBAB_SAH,
  STATUS_SAH,
  transisiDiizinkan,
} from '../../_lib/implementasi'

interface IdeProyek {
  id: string
  idea_code: string
  departemen: string
  kategori_project: string | null
  status: string | null
  antrean_sejak: string | null
  tgl_mulai: string | null
  tgl_selesai: string | null
  gagal: boolean
}

/**
 * POST /api/implementasi/{idea_code}/status — FR-IMP-002/003 (PR-401/PR-403)
 * Body: { ke, catatan, kendala?, lesson_learned?: { penyebab, uraian_kejadian, pelajaran, rekomendasi, link_dokumen? } }.
 * State machine (FR-IMP-002) + gerbang tim (E-IMP-004/E-IMP-003) + persetujuan panelis QCC/QCP (E-IMP-005)
 * + Lesson Learned wajib saat DITUTUP (E-IMP-002). Menulis riwayat status + audit.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'implementasi.kelola')
  if (!pengguna) return

  const ideaCode = kueri(req, 'idea_code')
  if (!ideaCode) {
    kirimGalat(res, 'E-VAL-001', { field: 'idea_code' })
    return
  }

  const supabase = db()
  const { data: ideData } = await supabase
    .from('ide')
    .select('id, idea_code, departemen, kategori_project, status, antrean_sejak, tgl_mulai, tgl_selesai, gagal')
    .eq('idea_code', ideaCode)
    .maybeSingle()
  const ide = ideData as IdeProyek | null
  if (!ide) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
    return
  }
  if (!pengguna.cakupan.semua_departemen && !pengguna.cakupan.departemen.includes(ide.departemen)) {
    kirimGalat(res, 'E-RBAC-001', { aksi: 'implementasi.kelola', departemen: ide.departemen })
    return
  }

  const body = badan(req)
  const ke = String(body.ke ?? '').toUpperCase()
  const catatan = typeof body.catatan === 'string' ? body.catatan.trim() : ''
  const kendala = String(body.kendala ?? '').toUpperCase()

  if (!STATUS_SAH.includes(ke)) {
    kirimGalat(res, 'E-VAL-001', { field: 'ke', sah: STATUS_SAH })
    return
  }
  if (!transisiDiizinkan(ide.status, ke)) {
    kirimGalat(res, 'E-IMP-001', { dari: ide.status, ke, diizinkan: daftarTransisi(ide.status) })
    return
  }
  if (!catatan) {
    kirimGalat(res, 'E-VAL-001', { field: 'catatan', alasan: 'Catatan wajib saat status berubah (BR-318)' })
    return
  }

  const [timData, charterData, presentasiData, riwayatJalan] = await Promise.all([
    supabase.from('ide_tim').select('peran_tim').eq('ide_id', ide.id),
    supabase.from('charter').select('id').eq('ide_id', ide.id).maybeSingle(),
    supabase
      .from('charter_presentasi')
      .select('keputusan')
      .eq('ide_id', ide.id)
      .order('presentasi_ke', { ascending: false })
      .limit(1),
    supabase.from('ide_riwayat_status').select('id').eq('ide_id', ide.id).eq('ke', 'DIJALANKAN').limit(1),
  ])

  const timRows = (timData.data ?? []) as { peran_tim: string }[]
  const gerbang = hitungGerbangTim(ide.kategori_project, timRows)
  const adaCharter = Boolean(charterData.data)
  const keputusanTerakhir =
    ((presentasiData.data ?? []) as { keputusan: string | null }[])[0]?.keputusan ?? null
  const pernahDijalankan = (riwayatJalan.data ?? []).length > 0 || ide.status === 'DIJALANKAN'
  const qccqcp = ide.kategori_project === 'QCC' || ide.kategori_project === 'QCP'

  if (ide.status === 'ANTRIAN' && ke === 'PERSIAPAN_PERSETUJUAN') {
    const punyaTim = timRows.length > 0
    if (!punyaTim && !(qccqcp && adaCharter)) {
      kirimGalat(
        res,
        'E-IMP-001',
        { syarat: 'Tim dibentuk ATAU charter diisi (QCC/QCP) (FR-IMP-002)' },
        'Perubahan status tidak diizinkan: syarat belum terpenuhi',
      )
      return
    }
  }

  if (ke === 'DIJALANKAN') {
    if (!gerbang.lengkap) {
      kirimGalat(res, 'E-IMP-004', {
        alasan: gerbang.alasan,
        inti: gerbang.inti,
        batas: [gerbang.batasMin, gerbang.batasMaks],
        komposisi: gerbang.jumlah,
      })
      return
    }
    if (qccqcp && keputusanTerakhir !== 'DISETUJUI') {
      kirimGalat(res, 'E-IMP-005', { kategori: ide.kategori_project, keputusan_terakhir: keputusanTerakhir })
      return
    }
  }

  if (ke === 'DITUNDA' && !KENDALA_SAH.includes(kendala)) {
    kirimGalat(res, 'E-VAL-001', { field: 'kendala', sah: KENDALA_SAH })
    return
  }

  let pelajaran: {
    penyebab: string
    uraian_kejadian: string
    pelajaran: string
    rekomendasi: string
    link_dokumen: string | null
  } | null = null

  if (ke === 'DITUTUP') {
    const ll = (body.lesson_learned ?? {}) as Record<string, unknown>
    const penyebab = String(ll.penyebab ?? '').toUpperCase()
    const uraian = String(ll.uraian_kejadian ?? '').trim()
    const pel = String(ll.pelajaran ?? '').trim()
    const rek = String(ll.rekomendasi ?? '').trim()
    if (!PENYEBAB_SAH.includes(penyebab) || !uraian || !pel || !rek) {
      kirimGalat(res, 'E-IMP-002', {
        field: ['penyebab', 'uraian_kejadian', 'pelajaran', 'rekomendasi'],
        penyebab_sah: PENYEBAB_SAH,
      })
      return
    }
    pelajaran = {
      penyebab,
      uraian_kejadian: uraian,
      pelajaran: pel,
      rekomendasi: rek,
      link_dokumen: typeof ll.link_dokumen === 'string' && ll.link_dokumen.trim() ? ll.link_dokumen.trim() : null,
    }
  }

  // ---------- Persistensi: ide → audit → riwayat → Lesson Learned ----------
  const sekarang = new Date()
  const hariIni = sekarang.toISOString().slice(0, 10)
  const perubahan: Record<string, unknown> = { status: ke, diperbarui_oleh: pengguna.id_karyawan }
  if (ke === 'ANTRIAN') perubahan.antrean_sejak = sekarang.toISOString()
  if (ke === 'DIJALANKAN' && !ide.tgl_mulai) perubahan.tgl_mulai = hariIni
  if (ke === 'SELESAI' && !ide.tgl_selesai) perubahan.tgl_selesai = hariIni
  const gagalBaru = ke === 'DITUTUP' && pernahDijalankan ? true : ide.gagal
  if (gagalBaru !== ide.gagal) perubahan.gagal = gagalBaru

  const pulihkan = async (): Promise<void> => {
    await supabase
      .from('ide')
      .update({
        status: ide.status,
        antrean_sejak: ide.antrean_sejak,
        tgl_mulai: ide.tgl_mulai,
        tgl_selesai: ide.tgl_selesai,
        gagal: ide.gagal,
      })
      .eq('id', ide.id)
  }

  const { error: errIde } = await supabase.from('ide').update(perubahan).eq('id', ide.id)
  if (errIde) {
    kirimGalat(res, 'E-SRV-001', { pesan: errIde.message })
    return
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'IMPLEMENTASI',
      entitas: 'IDEA CODE',
      entitas_id: ide.idea_code,
      aksi: 'UBAH_STATUS',
      nilai_sebelum: { status: ide.status, gagal: ide.gagal },
      nilai_sesudah: {
        status: ke,
        gagal: gagalBaru,
        kendala: ke === 'DITUNDA' ? kendala : null,
      },
      alasan: catatan,
      req,
    })
  } catch {
    await pulihkan()
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  const { error: errRiwayat } = await supabase.from('ide_riwayat_status').insert({
    ide_id: ide.id,
    dari: ide.status,
    ke,
    catatan,
    oleh_id: pengguna.id_karyawan,
    oleh_nama: pengguna.nama,
    kendala: ke === 'DITUNDA' ? kendala : null,
  })
  if (errRiwayat) {
    await pulihkan()
    kirimGalat(res, 'E-SRV-001', { pesan: errRiwayat.message })
    return
  }

  if (ke === 'DITUTUP' && pelajaran) {
    const { error: errLL } = await supabase
      .from('ide_lessons_learned')
      .upsert({ ide_id: ide.id, ...pelajaran, dicatat_oleh: pengguna.id_karyawan }, { onConflict: 'ide_id' })
    if (errLL) {
      await pulihkan()
      kirimGalat(res, 'E-SRV-001', { pesan: errLL.message })
      return
    }
  }

  kirimJson(res, 200, {
    ok: true,
    idea_code: ide.idea_code,
    dari: ide.status,
    ke,
    gagal: gagalBaru,
    gerbang_tim: gerbang,
  })
}
