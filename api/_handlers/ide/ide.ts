import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, tolakMetode, badan } from '../../_lib/http'
import { wajibSesi } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import {
  ASPEK_SAH,
  angkaAtauNull,
  bacaDokumentasi,
  bacaTarget,
  htmlKosong,
  kodeDeptCadangan,
  prefiksLampiranIde,
} from '../../_lib/ide'

/**
 * POST /api/ide — FR-IDE-001 + FR-IDE-002 (PR-301)
 * NIK = pengguna sesi (nama/unit/divisi/departemen dari master, BR-206); target QCDSMPEI
 * minimal 1 aspek; dokumentasi opsional ≤ 5 MB (E-IDE-002); IDEA CODE via `buat_idea_code()`
 * (atomik, BR-303). Lampiran diunggah dulu lewat `action=lampiran-unggah`; hanya path di folder
 * pengusul yang diterima. GET → daftar ide milik pengguna sendiri.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST' && req.method !== 'GET') {
    tolakMetode(res, ['GET', 'POST'])
    return
  }

  const pengguna = await wajibSesi(req, res)
  if (!pengguna) return

  const supabase = db()

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('ide')
      .select('idea_code, tahun_siklus, judul, status, kategori_project, gagal, antrean_sejak, dikirim_pada, diperbarui_pada')
      .eq('nik', pengguna.id_karyawan)
      .order('dikirim_pada', { ascending: false })
      .limit(100)
    if (error) {
      kirimGalat(res, 'E-SRV-001', { pesan: error.message })
      return
    }
    kirimJson(res, 200, { baris: data ?? [] })
    return
  }

  const body = badan(req)
  const teks = (kunci: string): string => (typeof body[kunci] === 'string' ? (body[kunci] as string).trim() : '')

  const judul = teks('judul')
  const deskripsi = teks('deskripsi_kondisi')
  const dampak = teks('dampak_masalah')
  const penyebab = teks('penyebab_akar_masalah')
  const usulan = teks('usulan_perbaikan')
  const scope = teks('scope_area')

  if (!judul || htmlKosong(deskripsi) || htmlKosong(dampak) || htmlKosong(penyebab) || htmlKosong(usulan)) {
    kirimGalat(res, 'E-VAL-001', {
      field: ['judul', 'deskripsi_kondisi', 'dampak_masalah', 'penyebab_akar_masalah', 'usulan_perbaikan'],
    })
    return
  }

  const { target, valid: targetValid } = bacaTarget(body.target)
  if (!targetValid) {
    kirimGalat(res, 'E-VAL-001', { field: 'target', aspek_sah: ASPEK_SAH })
    return
  }

  const { dok: dokumentasi, galat: galatDok } = bacaDokumentasi(body.dokumentasi)
  if (galatDok) {
    kirimGalat(res, 'E-IDE-002', galatDok)
    return
  }
  const prefiks = prefiksLampiranIde(pengguna.id_karyawan)
  if (dokumentasi.some((d) => !d.path_storage.startsWith(prefiks))) {
    kirimGalat(res, 'E-IDE-002', { sebab: 'lampiran_bukan_milik_pengusul' })
    return
  }

  const biaya = angkaAtauNull(body.perkiraan_biaya)
  if (biaya !== null && (Number.isNaN(biaya) || biaya < 0)) {
    kirimGalat(res, 'E-VAL-001', { field: 'perkiraan_biaya' })
    return
  }

  const { data: karyawanData } = await supabase
    .from('master_karyawan')
    .select('id_karyawan, nama, unit_usaha, divisi, departemen, aktif')
    .eq('id_karyawan', pengguna.id_karyawan)
    .maybeSingle()
  const k = karyawanData as
    | { id_karyawan: string; nama: string; unit_usaha: string; divisi: string; departemen: string; aktif: boolean }
    | null
  if (!k || k.aktif === false) {
    kirimGalat(res, 'E-AUTH-002', { sebab: 'karyawan_nonaktif' })
    return
  }

  const { data: deptData } = await supabase
    .from('master_departemen')
    .select('kode_dept')
    .eq('unit_usaha', k.unit_usaha)
    .eq('divisi', k.divisi)
    .eq('departemen', k.departemen)
    .maybeSingle()
  const kodeDept =
    ((deptData as { kode_dept?: string | null } | null)?.kode_dept ?? '').toUpperCase() || kodeDeptCadangan(k.departemen)

  const tahun = new Date().getFullYear()
  const { data: kodeData, error: errKode } = await supabase.rpc('buat_idea_code', {
    p_tahun: tahun,
    p_kode_dept: kodeDept,
  })
  if (errKode || !kodeData) {
    kirimGalat(res, 'E-SRV-001', { pesan: errKode?.message ?? 'buat_idea_code gagal' })
    return
  }
  const ideaCode = String(kodeData)

  const { data: ideData, error: errIde } = await supabase
    .from('ide')
    .insert({
      idea_code: ideaCode,
      tahun_siklus: tahun,
      nik: k.id_karyawan,
      nama_pengusul: k.nama,
      unit_usaha: k.unit_usaha,
      divisi: k.divisi,
      departemen: k.departemen,
      judul,
      scope_area: scope || null,
      deskripsi_kondisi: deskripsi,
      dampak_masalah: dampak,
      penyebab_akar_masalah: penyebab,
      usulan_perbaikan: usulan,
      perkiraan_biaya: biaya,
      diperbarui_oleh: pengguna.id_karyawan,
    })
    .select('id, idea_code')
    .maybeSingle()

  if (errIde || !ideData) {
    kirimGalat(res, 'E-SRV-001', { pesan: errIde?.message ?? 'gagal menyimpan ide' })
    return
  }
  const ide = ideData as { id: string; idea_code: string }

  const { error: errTarget } = await supabase
    .from('ide_target')
    .insert(target.map((t) => ({ ide_id: ide.id, aspek: t.aspek, target: t.target })))
  if (errTarget) {
    await supabase.from('ide').delete().eq('id', ide.id)
    kirimGalat(res, 'E-SRV-001', { pesan: errTarget.message })
    return
  }

  if (dokumentasi.length > 0) {
    const { error: errDok } = await supabase
      .from('ide_dokumentasi')
      .insert(dokumentasi.map((d) => ({ ide_id: ide.id, ...d, diunggah_oleh: pengguna.id_karyawan })))
    if (errDok) {
      await supabase.from('ide').delete().eq('id', ide.id)
      kirimGalat(res, 'E-SRV-001', { pesan: errDok.message })
      return
    }
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'IDE',
      entitas: 'IDEA CODE',
      entitas_id: ideaCode,
      aksi: 'BUAT',
      nilai_sesudah: {
        judul,
        tahun_siklus: tahun,
        kode_dept: kodeDept,
        target: target.map((t) => t.aspek),
        jumlah_dokumentasi: dokumentasi.length,
      },
      req,
    })
  } catch {
    await supabase.from('ide').delete().eq('id', ide.id)
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 201, {
    ok: true,
    idea_code: ide.idea_code,
    ide_id: ide.id,
    tahun_siklus: tahun,
    kode_dept: kodeDept,
    status: null,
  })
}
