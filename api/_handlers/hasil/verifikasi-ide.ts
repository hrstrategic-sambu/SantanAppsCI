import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { JENIS_KOMPONEN_SAH, angkaValid, bulat2, hitungTerverifikasi, jenisSavingDari } from '../../_lib/laporan'

interface LaporanVerif {
  id: string
  ide_id: string
  status: string
  tanpa_saving: boolean
  biaya_implementasi: number | string
  biaya_rutin_tahun1: number | string
  gross_terverifikasi: number | string | null
  net_terverifikasi: number | string | null
  jenis_saving: string | null
  diverifikasi_oleh: string | null
  diverifikasi_pada: string | null
  catatan_verifikasi: string | null
}

interface KomponenVerif {
  id: string
  no: number
  komponen: string
  klaim: number | string
  nilai_terverifikasi: number | string | null
  jenis: string | null
}

/**
 * POST /api/verifikasi/{idea_code} — FR-HSL-003/004/005 (BR-505, BR-506, BR-507, PR-602):
 * body `{ keputusan: 'TERVERIFIKASI' | 'KOREKSI', catatan?, komponen?: [{ id | no,
 * nilai_terverifikasi, jenis: HARD|SOFT }] }`. Hanya laporan berstatus DIKIRIM yang dapat
 * diverifikasi (tim sudah mengirim). `KOREKSI` wajib `catatan` → `E-HSL-002`. `TERVERIFIKASI`
 * wajib tiap komponen bernilai terverifikasi + jenis; menghitung `gross/net_terverifikasi` dan
 * `jenis_saving` (`NON_FINANSIAL`/`HARD`/`SOFT`/`CAMPURAN`). Izin `saving.verifikasi`
 * (KOMITE/FINANCE). Audit SAVING/VERIFIKASI (gagal ⇒ nilai dipulihkan).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'saving.verifikasi')
  if (!pengguna) return
  const ideaCode = (kueri(req, 'idea_code') ?? '').trim()
  if (!ideaCode) {
    kirimGalat(res, 'E-VAL-001', { field: 'idea_code' })
    return
  }
  const body = badan(req)
  const keputusan = String(body.keputusan ?? '').toUpperCase()
  if (keputusan !== 'TERVERIFIKASI' && keputusan !== 'KOREKSI') {
    kirimGalat(res, 'E-VAL-001', { field: 'keputusan', sah: ['TERVERIFIKASI', 'KOREKSI'] })
    return
  }
  const catatan = typeof body.catatan === 'string' && body.catatan.trim() ? body.catatan.trim() : null
  if (keputusan === 'KOREKSI' && !catatan) {
    kirimGalat(res, 'E-HSL-002', { field: 'catatan' })
    return
  }

  const supabase = db()
  const { data: ideData } = await supabase.from('ide').select('id, idea_code, judul').eq('idea_code', ideaCode).maybeSingle()
  const ide = ideData as { id: string; idea_code: string; judul: string } | null
  if (!ide) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
    return
  }
  const { data: lapData } = await supabase
    .from('laporan_hasil')
    .select(
      'id, ide_id, status, tanpa_saving, biaya_implementasi, biaya_rutin_tahun1, gross_terverifikasi, net_terverifikasi, jenis_saving, diverifikasi_oleh, diverifikasi_pada, catatan_verifikasi',
    )
    .eq('ide_id', ide.id)
    .maybeSingle()
  const lap = lapData as LaporanVerif | null
  if (!lap) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'Laporan hasil belum dibuat tim')
    return
  }
  if (lap.status !== 'DIKIRIM') {
    kirimGalat(
      res,
      'E-VAL-001',
      { status: lap.status },
      'Hanya laporan berstatus DIKIRIM yang dapat diverifikasi',
    )
    return
  }

  const { data: kompData } = await supabase
    .from('saving_komponen')
    .select('id, no, komponen, klaim, nilai_terverifikasi, jenis')
    .eq('laporan_id', lap.id)
    .order('no', { ascending: true })
  const komponen = (kompData ?? []) as KomponenVerif[]
  const masukan = Array.isArray(body.komponen) ? (body.komponen as unknown[]) : []
  const terverifikasiBaru = new Map<string, { nilai_terverifikasi: number; jenis: string }>()
  const salah: string[] = []
  for (const it of masukan) {
    const o = (it ?? {}) as { id?: unknown; no?: unknown; nilai_terverifikasi?: unknown; jenis?: unknown }
    const target =
      typeof o.id === 'string' && o.id.trim()
        ? komponen.find((k) => k.id === String(o.id).trim())
        : komponen.find((k) => Number(k.no) === Number(o.no))
    if (!target) {
      salah.push(`komponen ${String(o.id ?? o.no ?? '?')} tidak ditemukan`)
      continue
    }
    const nilai = angkaValid(o.nilai_terverifikasi)
    const jenis = String(o.jenis ?? '').toUpperCase()
    if (nilai === null) salah.push(`no${target.no}.nilai_terverifikasi`)
    if (!JENIS_KOMPONEN_SAH.includes(jenis)) salah.push(`no${target.no}.jenis`)
    if (nilai !== null && JENIS_KOMPONEN_SAH.includes(jenis)) {
      terverifikasiBaru.set(target.id, { nilai_terverifikasi: nilai, jenis })
    }
  }
  if (keputusan === 'TERVERIFIKASI' && !lap.tanpa_saving) {
    if (komponen.length === 0) {
      salah.push('komponen saving kosong — tandai tanpa_saving atau minta tim melengkapi')
    } else {
      for (const k of komponen) {
        if (!terverifikasiBaru.has(k.id)) salah.push(`no${k.no} belum terverifikasi (nilai + jenis)`)
      }
    }
  }
  if (salah.length > 0) {
    kirimGalat(res, 'E-VAL-001', { field: 'komponen', salah, jenis_sah: JENIS_KOMPONEN_SAH })
    return
  }

  const sesudah = komponen.map((k) => {
    const v = terverifikasiBaru.get(k.id)
    return {
      ...k,
      nilai_terverifikasi: v
        ? v.nilai_terverifikasi
        : k.nilai_terverifikasi === null
          ? null
          : Number(k.nilai_terverifikasi),
      jenis: v ? v.jenis : k.jenis,
    }
  })
  const biayaImpl = bulat2(Number(lap.biaya_implementasi))
  const biayaRutin = bulat2(Number(lap.biaya_rutin_tahun1))

  let grossT: number | null = null
  let netT: number | null = null
  let jenisSaving: 'NON_FINANSIAL' | 'HARD' | 'SOFT' | 'CAMPURAN' | null = null
  if (keputusan === 'TERVERIFIKASI') {
    const angka = sesudah.map((k) => (k.nilai_terverifikasi === null ? 0 : Number(k.nilai_terverifikasi)))
    const hasil = hitungTerverifikasi(angka, biayaImpl, biayaRutin)
    grossT = hasil.gross_terverifikasi
    netT = hasil.net_terverifikasi
    jenisSaving = jenisSavingDari(
      sesudah.map((k) => ({
        nilai_terverifikasi: k.nilai_terverifikasi === null ? null : Number(k.nilai_terverifikasi),
        jenis: k.jenis,
      })),
      Boolean(lap.tanpa_saving),
    )
  }

  for (const [idKom, v] of terverifikasiBaru) {
    const { error } = await supabase
      .from('saving_komponen')
      .update({ nilai_terverifikasi: v.nilai_terverifikasi, jenis: v.jenis })
      .eq('id', idKom)
    if (error) {
      kirimGalat(res, 'E-SRV-001', { pesan: error.message })
      return
    }
  }

  const sekarang = new Date().toISOString()
  const perubahan: Record<string, unknown> = {
    status: keputusan,
    diverifikasi_oleh: pengguna.id_karyawan,
    diverifikasi_pada: sekarang,
    catatan_verifikasi: catatan,
  }
  if (keputusan === 'TERVERIFIKASI') {
    perubahan.gross_terverifikasi = grossT
    perubahan.net_terverifikasi = netT
    perubahan.jenis_saving = jenisSaving
  }
  const { data: upd, error: errUpd } = await supabase
    .from('laporan_hasil')
    .update(perubahan)
    .eq('id', lap.id)
    .select('id')
    .maybeSingle()
  if (errUpd || !upd) {
    kirimGalat(res, 'E-SRV-001', { pesan: errUpd?.message ?? 'gagal memperbarui laporan' })
    return
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'SAVING',
      entitas: 'IDEA CODE',
      entitas_id: ide.idea_code,
      aksi: 'VERIFIKASI',
      nilai_sebelum: {
        status: lap.status,
        jenis_saving: lap.jenis_saving,
        gross_terverifikasi: lap.gross_terverifikasi,
        net_terverifikasi: lap.net_terverifikasi,
        komponen: komponen.map((k) => ({ no: k.no, nilai_terverifikasi: k.nilai_terverifikasi, jenis: k.jenis })),
      },
      nilai_sesudah: {
        status: keputusan,
        jenis_saving: jenisSaving,
        gross_terverifikasi: grossT,
        net_terverifikasi: netT,
        catatan,
        komponen: sesudah.map((k) => ({ no: k.no, nilai_terverifikasi: k.nilai_terverifikasi, jenis: k.jenis })),
      },
      req,
    })
  } catch {
    await supabase
      .from('laporan_hasil')
      .update({
        status: lap.status,
        diverifikasi_oleh: lap.diverifikasi_oleh,
        diverifikasi_pada: lap.diverifikasi_pada,
        catatan_verifikasi: lap.catatan_verifikasi,
        gross_terverifikasi: lap.gross_terverifikasi === null ? null : Number(lap.gross_terverifikasi),
        net_terverifikasi: lap.net_terverifikasi === null ? null : Number(lap.net_terverifikasi),
        jenis_saving: lap.jenis_saving,
      })
      .eq('id', lap.id)
    for (const [idKom] of terverifikasiBaru) {
      const lamaK = komponen.find((k) => k.id === idKom)
      await supabase
        .from('saving_komponen')
        .update({ nilai_terverifikasi: lamaK?.nilai_terverifikasi ?? null, jenis: lamaK?.jenis ?? null })
        .eq('id', idKom)
    }
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, {
    ok: true,
    idea_code: ide.idea_code,
    status: keputusan,
    gross_terverifikasi:
      keputusan === 'TERVERIFIKASI' ? grossT : lap.gross_terverifikasi === null ? null : Number(lap.gross_terverifikasi),
    net_terverifikasi:
      keputusan === 'TERVERIFIKASI' ? netT : lap.net_terverifikasi === null ? null : Number(lap.net_terverifikasi),
    jenis_saving: keputusan === 'TERVERIFIKASI' ? jenisSaving : lap.jenis_saving,
    catatan,
    diverifikasi_pada: sekarang,
  })
}
