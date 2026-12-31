import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { hitungGerbangTim, PERAN_TIM_SAH } from '../../_lib/implementasi'

const BATAS: Record<string, number> = { CI_SPONSOR: 1, CI_ADVOCATE: 1, KETUA: 1, ANGGOTA: 20, AHLI_PENDUKUNG: 10 }

/**
 * POST /api/implementasi/{idea_code}/tim — FR-IMP-004 (BR-316)
 * Body { aksi: 'TAMBAH' | 'HAPUS', peran_tim, nik }. Komposisi CI SPONSOR 1 · CI ADVOCATE 0..1 ·
 * KETUA 1 · ANGGOTA ≤ 20 · AHLI PENDUKUNG ≤ 10; inti (KETUA+ANGGOTA) SS 1–3 · QCC 3–8 · QCP 3–10
 * → pelanggaran `E-IMP-003`. Audit IMPLEMENTASI/UBAH_TIM.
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
    .select('id, idea_code, departemen, kategori_project')
    .eq('idea_code', ideaCode)
    .maybeSingle()
  const ide = ideData as { id: string; idea_code: string; departemen: string; kategori_project: string | null } | null
  if (!ide) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
    return
  }
  if (!pengguna.cakupan.semua_departemen && !pengguna.cakupan.departemen.includes(ide.departemen)) {
    kirimGalat(res, 'E-RBAC-001', { aksi: 'implementasi.kelola', departemen: ide.departemen })
    return
  }

  const body = badan(req)
  const aksi = String(body.aksi ?? '').toUpperCase()
  const peranTim = String(body.peran_tim ?? '').toUpperCase()
  const nik = String(body.nik ?? '').trim()
  if ((aksi !== 'TAMBAH' && aksi !== 'HAPUS') || !PERAN_TIM_SAH.includes(peranTim) || !nik) {
    kirimGalat(res, 'E-VAL-001', {
      field: ['aksi', 'peran_tim', 'nik'],
      aksi_sah: ['TAMBAH', 'HAPUS'],
      peran_sah: PERAN_TIM_SAH,
    })
    return
  }

  const { data: timLama } = await supabase
    .from('ide_tim')
    .select('id, peran_tim, nik, nama, departemen')
    .eq('ide_id', ide.id)
  const sebelum = (timLama ?? []) as Array<{ id: string; peran_tim: string; nik: string; nama: string; departemen: string | null }>
  const gerbangSebelum = hitungGerbangTim(ide.kategori_project, sebelum)

  if (aksi === 'TAMBAH') {
    const jumlahPeran = sebelum.filter((t) => t.peran_tim === peranTim).length
    if (jumlahPeran >= BATAS[peranTim]) {
      kirimGalat(res, 'E-IMP-003', {
        peran_tim: peranTim,
        batas: BATAS[peranTim],
        alasan: `${peranTim} maksimal ${BATAS[peranTim]} (BR-316)`,
      })
      return
    }
    if (peranTim === 'KETUA' || peranTim === 'ANGGOTA') {
      const intiBaru = gerbangSebelum.inti + 1
      if (intiBaru > gerbangSebelum.batasMaks) {
        kirimGalat(res, 'E-IMP-003', {
          alasan: `Ukuran inti (KETUA+ANGGOTA) maksimal ${gerbangSebelum.batasMaks} untuk ${ide.kategori_project ?? 'kategori ini'} (BR-316)`,
          inti_baru: intiBaru,
        })
        return
      }
    }

    const { data: karyawan } = await supabase
      .from('master_karyawan')
      .select('id_karyawan, nama, departemen, aktif')
      .eq('id_karyawan', nik)
      .maybeSingle()
    const k = karyawan as { id_karyawan: string; nama: string; departemen: string; aktif: boolean } | null
    if (!k || k.aktif === false) {
      kirimGalat(res, 'E-VAL-001', { field: 'nik', nik }, 'NIK tidak ditemukan atau karyawan nonaktif')
      return
    }

    const { data: baru, error } = await supabase
      .from('ide_tim')
      .insert({
        ide_id: ide.id,
        peran_tim: peranTim,
        nik: k.id_karyawan,
        nama: k.nama,
        departemen: k.departemen,
        ditambahkan_oleh: pengguna.id_karyawan,
      })
      .select('id')
      .maybeSingle()

    if (error || !baru) {
      kirimGalat(res, 'E-IMP-003', { pesan: error?.message ?? 'gagal menambah anggota tim' })
      return
    }

    const gerbangSesudah = hitungGerbangTim(ide.kategori_project, [...sebelum, { peran_tim: peranTim }])
    try {
      await catatAudit({
        pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
        modul: 'IMPLEMENTASI',
        entitas: 'IDEA CODE',
        entitas_id: ide.idea_code,
        aksi: 'UBAH_TIM',
        nilai_sebelum: { tim: gerbangSebelum.jumlah, inti: gerbangSebelum.inti },
        nilai_sesudah: {
          aksi: 'TAMBAH',
          peran_tim: peranTim,
          nik: k.id_karyawan,
          nama: k.nama,
          tim: gerbangSesudah.jumlah,
          inti: gerbangSesudah.inti,
        },
        req,
      })
    } catch {
      await supabase.from('ide_tim').delete().eq('id', (baru as { id: string }).id)
      kirimGalat(res, 'E-AUDIT-001')
      return
    }

    kirimJson(res, 200, { ok: true, aksi: 'TAMBAH', gerbang_tim: gerbangSesudah })
    return
  }

  // ---------- HAPUS ----------
  const { data: dihapus, error: errHapus } = await supabase
    .from('ide_tim')
    .delete()
    .eq('ide_id', ide.id)
    .eq('peran_tim', peranTim)
    .eq('nik', nik)
    .select('id, peran_tim, nik, nama, departemen')
    .maybeSingle()

  if (errHapus || !dihapus) {
    kirimGalat(res, 'E-VAL-001', { peran_tim: peranTim, nik }, 'Anggota tim tidak ditemukan')
    return
  }
  const terhapus = dihapus as { id: string; peran_tim: string; nik: string; nama: string; departemen: string | null }

  const gerbangSesudah = hitungGerbangTim(
    ide.kategori_project,
    sebelum.filter((t) => !(t.peran_tim === peranTim && t.nik === nik)),
  )
  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'IMPLEMENTASI',
      entitas: 'IDEA CODE',
      entitas_id: ide.idea_code,
      aksi: 'UBAH_TIM',
      nilai_sebelum: {
        peran_tim: terhapus.peran_tim,
        nik: terhapus.nik,
        nama: terhapus.nama,
        tim: gerbangSebelum.jumlah,
        inti: gerbangSebelum.inti,
      },
      nilai_sesudah: { aksi: 'HAPUS', tim: gerbangSesudah.jumlah, inti: gerbangSesudah.inti },
      req,
    })
  } catch {
    await supabase.from('ide_tim').insert({
      ide_id: ide.id,
      peran_tim: terhapus.peran_tim,
      nik: terhapus.nik,
      nama: terhapus.nama,
      departemen: terhapus.departemen,
      ditambahkan_oleh: pengguna.id_karyawan,
    })
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, { ok: true, aksi: 'HAPUS', gerbang_tim: gerbangSesudah })
}
