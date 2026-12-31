import type { VercelRequest, VercelResponse } from '@vercel/node'
import * as XLSX from 'xlsx'
import { db } from '../../_lib/supabase'
import { ambilIp, kirimGalat, kirimJson, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin, type Peran } from '../../_lib/auth'
import { cakupanBawaan, petakanHeader, validasiBaris, type DataKaryawan } from '../../_lib/masterUnggah'

const BATAS_BYTE = 4 * 1024 * 1024
const KOLOM_BANDING = [
  'reg_no',
  'nama',
  'unit_usaha',
  'divisi',
  'departemen',
  'bagian',
  'jabatan',
  'peran_ci',
  'kode_kpi',
  'role',
] as const

/**
 * POST /api/master?action=unggah — FR-MK-001…FR-MK-004 (PR-201), format 12 kolom:
 * No | REG NO | ID KARYAWAN | NAMA | UNIT USAHA | DIVISI | DEPARTEMEN | BAGIAN | JABATAN | PERAN | KODE | ROLE
 * Body JSON: { nama_berkas, isi_base64, catatan? } — berkas .xlsx/.xls/.csv (base64; batas ≈ 4 MB).
 * Header dipetakan berdasarkan nama. Baris gagal → `master_karyawan_unggah_gagal`; baris valid → upsert
 * per ID KARYAWAN (kode unik + kredensial login). PERAN/KODE → peran_ci/kode_kpi; ROLE disinkronkan
 * ke `pengguna_peran` (KARYAWAN selalu aktif; peran lain yang tidak tercantum dinonaktifkan).
 * Audit `MASTER_KARYAWAN/UNGGAH` + per karyawan, serta `AKSES/UBAH_PERAN` untuk perubahan peran.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'master_karyawan.unggah')
  if (!pengguna) return

  const body = badan(req)
  const namaBerkas = typeof body.nama_berkas === 'string' ? body.nama_berkas.trim() : ''
  const isiBase64 = typeof body.isi_base64 === 'string' ? body.isi_base64.trim() : ''
  if (!namaBerkas || !isiBase64) {
    kirimGalat(res, 'E-VAL-001', { field: ['nama_berkas', 'isi_base64'] })
    return
  }
  const namaKecil = namaBerkas.toLowerCase()
  if (!namaKecil.endsWith('.xlsx') && !namaKecil.endsWith('.xls') && !namaKecil.endsWith('.csv')) {
    kirimGalat(res, 'E-VAL-001', { field: 'nama_berkas', pesan: 'Berkas harus .xlsx / .xls / .csv' })
    return
  }
  if (!/^[A-Za-z0-9+/=\s]+$/.test(isiBase64)) {
    kirimGalat(res, 'E-VAL-001', { field: 'isi_base64', pesan: 'Bukan base64 yang valid' })
    return
  }
  const buffer = Buffer.from(isiBase64, 'base64')
  if (buffer.length === 0 || buffer.length > BATAS_BYTE) {
    kirimGalat(res, 'E-VAL-001', { ukuran_byte: buffer.length, batas_byte: BATAS_BYTE }, 'Ukuran berkas tidak valid')
    return
  }

  let baris: unknown[][] = []
  try {
    const wb = namaKecil.endsWith('.csv')
      ? XLSX.read(buffer.toString('utf8'), { type: 'string' })
      : XLSX.read(buffer, { type: 'buffer' })
    const lembar = wb.Sheets[wb.SheetNames[0]]
    baris = XLSX.utils.sheet_to_json(lembar, { header: 1, raw: false, defval: '' }) as unknown[][]
  } catch {
    kirimGalat(res, 'E-VAL-001', { pesan: 'Berkas tidak dapat dibaca' })
    return
  }
  if (baris.length < 2) {
    kirimGalat(res, 'E-VAL-001', { pesan: 'Berkas tidak memiliki baris data' })
    return
  }

  const { indeks, hilang } = petakanHeader(baris[0])
  if (hilang.length > 0) {
    kirimGalat(res, 'E-MK-001', { kolom_hilang: hilang })
    return
  }

  const supabase = db()
  const { data: kpiData, error: errKpi } = await supabase.from('master_kpi').select('kode, peran')
  if (errKpi) {
    kirimGalat(res, 'E-SRV-001', { pesan: errKpi.message })
    return
  }
  const kpiPeran = new Map(
    ((kpiData ?? []) as Array<{ kode: string; peran: string }>).map((k) => [k.kode.toUpperCase(), k.peran]),
  )

  const dataBaris = baris.slice(1).filter((r) => r.some((sel) => String(sel ?? '').trim() !== ''))
  const terlihat = new Map<string, number>()
  const valid: Array<{ data: DataKaryawan; peranAplikasi: Peran[] }> = []
  const gagal: Array<{ nomor_baris: number; kode: string; alasan: string; data: Record<string, string> }> = []

  dataBaris.forEach((r, i) => {
    const nomorBaris = i + 2
    const mentah: Record<string, string> = {}
    for (const [field, idx] of Object.entries(indeks)) mentah[field] = String(r[idx] ?? '').trim()

    const id = mentah.id_karyawan
    if (id && terlihat.has(id)) {
      gagal.push({
        nomor_baris: nomorBaris,
        kode: 'E-MK-003',
        alasan: `ID Karyawan duplikat di dalam berkas (baris asal ${terlihat.get(id)})`,
        data: mentah,
      })
      return
    }
    const { data, peranAplikasi, galat } = validasiBaris(mentah, kpiPeran)
    if (galat || !data) {
      gagal.push({
        nomor_baris: nomorBaris,
        kode: galat?.kode ?? 'E-VAL-001',
        alasan: galat?.alasan ?? 'Baris tidak valid',
        data: mentah,
      })
      return
    }
    terlihat.set(id, nomorBaris)
    valid.push({ data, peranAplikasi })
  })

  const { data: unggahData, error: errUnggah } = await supabase
    .from('master_karyawan_unggah')
    .insert({
      nama_berkas: namaBerkas,
      ukuran_berkas: buffer.length,
      jumlah_baris: dataBaris.length,
      jumlah_diterima: 0,
      jumlah_ditolak: gagal.length,
      diunggah_oleh: pengguna.id_karyawan,
      catatan: typeof body.catatan === 'string' && body.catatan.trim() ? body.catatan.trim() : null,
    })
    .select('id')
    .maybeSingle()
  if (errUnggah || !unggahData) {
    kirimGalat(res, 'E-SRV-001', { pesan: errUnggah?.message ?? 'gagal membuat log unggah' })
    return
  }
  const unggahId = (unggahData as { id: string }).id

  for (let i = 0; i < gagal.length; i += 200) {
    const potong = gagal.slice(i, i + 200).map((g) => ({
      unggah_id: unggahId,
      nomor_baris: g.nomor_baris,
      alasan: `${g.kode}: ${g.alasan}`,
      data: g.data,
    }))
    await supabase.from('master_karyawan_unggah_gagal').insert(potong)
  }

  const ids = valid.map((v) => String(v.data.id_karyawan))
  const lamaPeta = new Map<string, Record<string, unknown>>()
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await supabase
      .from('master_karyawan')
      .select(['id_karyawan', ...KOLOM_BANDING, 'peran_ci_ditetapkan_pada', 'peran_ci_ditetapkan_oleh'].join(','))
      .in('id_karyawan', ids.slice(i, i + 200))
    for (const r of (data ?? []) as unknown as Array<Record<string, unknown>>) lamaPeta.set(String(r.id_karyawan), r)
  }

  for (let i = 0; i < valid.length; i += 100) {
    const sekarang = new Date().toISOString()
    const potong = valid.slice(i, i + 100).map((v) => {
      const lama = lamaPeta.get(v.data.id_karyawan)
      const peranBerubah = !lama || String(lama.peran_ci ?? '') !== v.data.peran_ci
      return {
        ...v.data,
        // Kunci seragam per baris (bulk upsert): bawa nilai lama bila PERAN tidak berubah.
        peran_ci_ditetapkan_pada: peranBerubah ? sekarang : (lama?.peran_ci_ditetapkan_pada ?? null),
        peran_ci_ditetapkan_oleh: peranBerubah ? pengguna.id_karyawan : (lama?.peran_ci_ditetapkan_oleh ?? null),
        unggah_id: unggahId,
        diperbarui_oleh: pengguna.id_karyawan,
      }
    })
    const { error } = await supabase.from('master_karyawan').upsert(potong, { onConflict: 'id_karyawan' })
    if (error) {
      await supabase
        .from('master_karyawan_unggah')
        .update({ jumlah_diterima: 0, catatan: `E-MK-010: ${error.message}` })
        .eq('id', unggahId)
      kirimGalat(res, 'E-MK-010', { pesan: error.message })
      return
    }
  }

  await supabase
    .from('master_karyawan_unggah')
    .update({ jumlah_diterima: valid.length, jumlah_ditolak: gagal.length })
    .eq('id', unggahId)

  // Sinkron ROLE → pengguna_peran. Cakupan peran yang sudah ada dipertahankan; baris baru memakai
  // cakupan bawaan. ADMINISTRATOR milik pengunggah tidak pernah dinonaktifkan (cegah terkunci).
  const auditPeran: Array<{ id: string; sebelum: Peran[]; sesudah: Peran[] }> = []
  let galatPeran = ''
  {
    const lamaPeran = new Map<string, Array<{ id: string; peran: Peran; aktif: boolean }>>()
    for (let i = 0; i < ids.length; i += 200) {
      const { data } = await supabase
        .from('pengguna_peran')
        .select('id, id_karyawan, peran, aktif')
        .in('id_karyawan', ids.slice(i, i + 200))
      for (const r of (data ?? []) as Array<{ id: string; id_karyawan: string; peran: Peran; aktif: boolean }>) {
        const daftar = lamaPeran.get(r.id_karyawan) ?? []
        daftar.push(r)
        lamaPeran.set(r.id_karyawan, daftar)
      }
    }
    const sisipan: Array<Record<string, unknown>> = []
    const aktifkan: string[] = []
    const nonaktifkan: string[] = []
    for (const v of valid) {
      const id = v.data.id_karyawan
      const target = Array.from(new Set<Peran>(['KARYAWAN', ...v.peranAplikasi]))
      const lama = lamaPeran.get(id) ?? []
      const sebelum = lama.filter((r) => r.aktif).map((r) => r.peran)
      for (const p of target) {
        const baris = lama.find((r) => r.peran === p)
        if (!baris) {
          sisipan.push({ id_karyawan: id, peran: p, aktif: true, diberikan_oleh: pengguna.id_karyawan, ...cakupanBawaan(p, v.data) })
        } else if (!baris.aktif) {
          aktifkan.push(baris.id)
        }
      }
      for (const r of lama) {
        if (!r.aktif || target.includes(r.peran)) continue
        if (id === pengguna.id_karyawan && r.peran === 'ADMINISTRATOR') continue
        nonaktifkan.push(r.id)
      }
      const sesudah = Array.from(
        new Set([...target, ...(id === pengguna.id_karyawan && sebelum.includes('ADMINISTRATOR') ? (['ADMINISTRATOR'] as Peran[]) : [])]),
      )
      if ([...sebelum].sort().join() !== [...sesudah].sort().join()) auditPeran.push({ id, sebelum, sesudah })
    }
    for (let i = 0; i < sisipan.length && !galatPeran; i += 200) {
      const { error } = await supabase.from('pengguna_peran').insert(sisipan.slice(i, i + 200))
      if (error) galatPeran = error.message
    }
    for (const [daftar, aktif] of [
      [aktifkan, true],
      [nonaktifkan, false],
    ] as const) {
      for (let i = 0; i < daftar.length && !galatPeran; i += 200) {
        const { error } = await supabase.from('pengguna_peran').update({ aktif }).in('id', daftar.slice(i, i + 200))
        if (error) galatPeran = error.message
      }
    }
  }

  // Audit: 1 baris UNGGAH + per karyawan (TAMBAH / UBAH hanya bila ada kolom berubah) — FR-MK-004
  const ua = req.headers['user-agent']
  const dasarAudit = {
    pelaku_id_karyawan: pengguna.id_karyawan,
    pelaku_nama: pengguna.nama,
    pelaku_peran: pengguna.peran.join(','),
    ip: ambilIp(req),
    user_agent: typeof ua === 'string' ? ua : null,
  }
  const auditBaris: Array<Record<string, unknown>> = [
    {
      ...dasarAudit,
      modul: 'MASTER_KARYAWAN',
      entitas: 'UNGGAH',
      entitas_id: unggahId,
      aksi: 'UNGGAH',
      nilai_sesudah: {
        nama_berkas: namaBerkas,
        jumlah_baris: dataBaris.length,
        jumlah_diterima: valid.length,
        jumlah_ditolak: gagal.length,
      },
    },
  ]
  for (const v of valid) {
    const id = String(v.data.id_karyawan)
    const lama = lamaPeta.get(id)
    if (!lama) {
      auditBaris.push({
        ...dasarAudit,
        modul: 'MASTER_KARYAWAN',
        entitas: 'ID KARYAWAN',
        entitas_id: id,
        aksi: 'TAMBAH',
        nilai_sesudah: v.data,
      })
      continue
    }
    const sebelum: Record<string, unknown> = {}
    const sesudah: Record<string, unknown> = {}
    for (const kolom of KOLOM_BANDING) {
      const a = lama[kolom] ?? null
      const b = v.data[kolom] ?? null
      if (String(a ?? '') !== String(b ?? '')) {
        sebelum[kolom] = a
        sesudah[kolom] = b
      }
    }
    if (Object.keys(sesudah).length > 0) {
      auditBaris.push({
        ...dasarAudit,
        modul: 'MASTER_KARYAWAN',
        entitas: 'ID KARYAWAN',
        entitas_id: id,
        aksi: 'UBAH',
        nilai_sebelum: sebelum,
        nilai_sesudah: sesudah,
      })
    }
  }

  for (const a of auditPeran) {
    auditBaris.push({
      ...dasarAudit,
      modul: 'AKSES',
      entitas: 'ID KARYAWAN',
      entitas_id: a.id,
      aksi: 'UBAH_PERAN',
      alasan: 'Sinkron ROLE dari unggah Master Karyawan',
      nilai_sebelum: { peran: a.sebelum },
      nilai_sesudah: { peran: a.sesudah },
    })
  }

  let auditGagal = false
  for (let i = 0; i < auditBaris.length; i += 200) {
    const { error } = await supabase.from('audit_trail').insert(auditBaris.slice(i, i + 200))
    if (error) {
      auditGagal = true
      break
    }
  }

  kirimJson(res, 200, {
    unggah_id: unggahId,
    nama_berkas: namaBerkas,
    jumlah_baris: dataBaris.length,
    jumlah_diterima: valid.length,
    jumlah_ditolak: gagal.length,
    gagal: gagal.map((g) => ({ nomor_baris: g.nomor_baris, kode: g.kode, alasan: g.alasan })),
    unduh_gagal: gagal.length > 0 ? `/api/master?action=unggah-gagal&id=${encodeURIComponent(unggahId)}` : null,
    peran_berubah: auditPeran.length,
    sinkron_peran: galatPeran ? `GAGAL — ${galatPeran}` : 'OK',
    audit: auditGagal ? 'GAGAL — periksa audit_trail (E-AUDIT-001)' : 'OK',
  })
}
