import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import {
  ASPEK_SAH,
  CAPAIAN_SAH,
  STATUS_BOLEH_UBAH,
  angkaValid,
  hitungKlaim,
} from '../../_lib/laporan'

interface IdeLapor {
  id: string
  idea_code: string
  judul: string
  kategori_project: string | null
  status: string | null
  nik: string
  tahun_siklus: number
}

interface LaporanBaris {
  id: string
  ide_id: string
  status: string
  nomor_sop: string | null
  tanpa_saving: boolean
  biaya_implementasi: number | string
  biaya_rutin_tahun1: number | string
  gross_klaim: number | string | null
  net_klaim: number | string | null
  gross_terverifikasi: number | string | null
  net_terverifikasi: number | string | null
  jenis_saving: string | null
  dikirim_oleh: string | null
  dikirim_pada: string | null
  diverifikasi_oleh: string | null
  diverifikasi_pada: string | null
  catatan_verifikasi: string | null
}

interface KomponenBaris {
  id: string
  no: number
  komponen: string
  dasar_perhitungan: string
  link_data: string | null
  klaim: number | string
  nilai_terverifikasi: number | string | null
  jenis: string | null
}

interface RealisasiBaris {
  id: string
  aspek: string
  target: string | null
  sebelum: string | null
  sesudah: string | null
  capaian: string
}

const KOLOM_IDE = 'id, idea_code, judul, kategori_project, status, nik, tahun_siklus'
const KOLOM_LAPORAN =
  'id, ide_id, status, nomor_sop, tanpa_saving, biaya_implementasi, biaya_rutin_tahun1, gross_klaim, net_klaim, gross_terverifikasi, net_terverifikasi, jenis_saving, dikirim_oleh, dikirim_pada, diverifikasi_oleh, diverifikasi_pada, catatan_verifikasi'

/** GET /api/laporan/{idea_code} — laporan hasil & saving satu ide (FR-HSL-001/002). Izin `laporan.baca`. */
async function detail(req: VercelRequest, res: VercelResponse): Promise<void> {
  const pengguna = await wajibIzin(req, res, 'laporan.baca')
  if (!pengguna) return
  const ideaCode = (kueri(req, 'idea_code') ?? '').trim()
  if (!ideaCode) {
    kirimGalat(res, 'E-VAL-001', { field: 'idea_code' })
    return
  }
  const supabase = db()
  const { data: ideData } = await supabase.from('ide').select(KOLOM_IDE).eq('idea_code', ideaCode).maybeSingle()
  const ide = ideData as IdeLapor | null
  if (!ide) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
    return
  }
  const [paQ, lapQ] = await Promise.all([
    supabase.from('penilaian_akhir').select('nilai_akhir, band_poin, ditetapkan_pada').eq('ide_id', ide.id).maybeSingle(),
    supabase.from('laporan_hasil').select(KOLOM_LAPORAN).eq('ide_id', ide.id).maybeSingle(),
  ])
  if (paQ.error || lapQ.error) {
    kirimGalat(res, 'E-SRV-001', { pesan: paQ.error?.message ?? lapQ.error?.message ?? 'gagal memuat laporan' })
    return
  }
  const laporan = lapQ.data as LaporanBaris | null
  let saving: KomponenBaris[] = []
  let realisasi: RealisasiBaris[] = []
  if (laporan) {
    const [saQ, reQ] = await Promise.all([
      supabase
        .from('saving_komponen')
        .select('id, no, komponen, dasar_perhitungan, link_data, klaim, nilai_terverifikasi, jenis')
        .eq('laporan_id', laporan.id)
        .order('no', { ascending: true }),
      supabase
        .from('realisasi_target')
        .select('id, aspek, target, sebelum, sesudah, capaian')
        .eq('laporan_id', laporan.id)
        .order('aspek', { ascending: true }),
    ])
    saving = (saQ.data ?? []) as KomponenBaris[]
    realisasi = (reQ.data ?? []) as RealisasiBaris[]
  }
  const siapKirim = Boolean(paQ.data) && ide.status === 'SELESAI'
  kirimJson(res, 200, {
    ide,
    penilaian_akhir: paQ.data ?? null,
    laporan,
    saving,
    realisasi,
    siap_kirim: siapKirim,
    boleh_ubah: !laporan || STATUS_BOLEH_UBAH.includes(laporan.status),
  })
}

/**
 * POST /api/laporan/{idea_code} — FR-HSL-001/002 (BR-501…BR-504, PR-601):
 * body `{ aksi: 'SIMPAN'|'KIRIM', nomor_sop?, tanpa_saving?, biaya_implementasi?,
 * biaya_rutin_tahun1?, saving?: [{komponen, dasar_perhitungan, link_data?, klaim}],
 * realisasi?: [{aspek, target?, sebelum, sesudah, capaian}] }`.
 * Tim hanya dapat mengubah laporan berstatus DRAF/KOREKSI; KIRIM memerlukan nilai akhir +
 * proyek SELESAI (BR-501) dan syarat BR-503 → `E-HSL-001` + daftar `kurang`. Izin `laporan.kelola`.
 * Audit LAPORAN/SIMPAN|KIRIM (gagal ⇒ laporan + rincian sebelumnya dipulihkan).
 */
async function simpan(req: VercelRequest, res: VercelResponse): Promise<void> {
  const pengguna = await wajibIzin(req, res, 'laporan.kelola')
  if (!pengguna) return
  const ideaCode = (kueri(req, 'idea_code') ?? '').trim()
  if (!ideaCode) {
    kirimGalat(res, 'E-VAL-001', { field: 'idea_code' })
    return
  }
  const body = badan(req)
  const aksi = String(body.aksi ?? 'SIMPAN').toUpperCase()
  if (aksi !== 'SIMPAN' && aksi !== 'KIRIM') {
    kirimGalat(res, 'E-VAL-001', { field: 'aksi', sah: ['SIMPAN', 'KIRIM'] })
    return
  }

  const supabase = db()
  const { data: ideData } = await supabase.from('ide').select(KOLOM_IDE).eq('idea_code', ideaCode).maybeSingle()
  const ide = ideData as IdeLapor | null
  if (!ide) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
    return
  }

  const { data: lapData } = await supabase
    .from('laporan_hasil')
    .select(KOLOM_LAPORAN)
    .eq('ide_id', ide.id)
    .maybeSingle()
  const lama = lapData as LaporanBaris | null
  if (lama && !STATUS_BOLEH_UBAH.includes(lama.status)) {
    kirimGalat(
      res,
      'E-VAL-001',
      { status: lama.status },
      `Laporan berstatus ${lama.status} tidak dapat diubah tim (FR-HSL-001)`,
    )
    return
  }

  let savingLama: KomponenBaris[] = []
  let realisasiLama: RealisasiBaris[] = []
  if (lama) {
    const [saQ, reQ] = await Promise.all([
      supabase
        .from('saving_komponen')
        .select('id, no, komponen, dasar_perhitungan, link_data, klaim, nilai_terverifikasi, jenis')
        .eq('laporan_id', lama.id)
        .order('no', { ascending: true }),
      supabase
        .from('realisasi_target')
        .select('id, aspek, target, sebelum, sesudah, capaian')
        .eq('laporan_id', lama.id)
        .order('aspek', { ascending: true }),
    ])
    savingLama = (saQ.data ?? []) as KomponenBaris[]
    realisasiLama = (reQ.data ?? []) as RealisasiBaris[]
  }

  const nomorSop =
    typeof body.nomor_sop === 'string' ? body.nomor_sop.trim() || null : (lama?.nomor_sop ?? null)
  const tanpaSaving =
    typeof body.tanpa_saving === 'boolean' ? body.tanpa_saving : (lama?.tanpa_saving ?? false)

  let biayaImpl = Number(lama?.biaya_implementasi ?? 0)
  if (body.biaya_implementasi !== undefined) {
    const v = angkaValid(body.biaya_implementasi)
    if (v === null) {
      kirimGalat(res, 'E-VAL-001', { field: 'biaya_implementasi' })
      return
    }
    biayaImpl = v
  }
  let biayaRutin = Number(lama?.biaya_rutin_tahun1 ?? 0)
  if (body.biaya_rutin_tahun1 !== undefined) {
    const v = angkaValid(body.biaya_rutin_tahun1)
    if (v === null) {
      kirimGalat(res, 'E-VAL-001', { field: 'biaya_rutin_tahun1' })
      return
    }
    biayaRutin = v
  }

  type InputKomp = { no: number; komponen: string; dasar_perhitungan: string; link_data: string | null; klaim: number }
  let komponenBaru: InputKomp[]
  if (body.saving !== undefined) {
    if (!Array.isArray(body.saving)) {
      kirimGalat(res, 'E-VAL-001', { field: 'saving', pesan: 'Harus berupa larik' })
      return
    }
    const salah: string[] = []
    komponenBaru = (body.saving as unknown[]).map((item, i) => {
      const o = (item ?? {}) as Record<string, unknown>
      const komponen = String(o.komponen ?? '').trim()
      const dasar = String(o.dasar_perhitungan ?? '').trim()
      const link = typeof o.link_data === 'string' && o.link_data.trim() ? o.link_data.trim() : null
      const klaim = angkaValid(o.klaim ?? 0)
      if (!komponen) salah.push(`saving[${i}].komponen`)
      if (!dasar) salah.push(`saving[${i}].dasar_perhitungan`)
      if (klaim === null) salah.push(`saving[${i}].klaim`)
      return { no: i + 1, komponen, dasar_perhitungan: dasar, link_data: link, klaim: klaim ?? 0 }
    })
    if (salah.length > 0) {
      kirimGalat(res, 'E-VAL-001', { field: 'saving', salah })
      return
    }
    if (komponenBaru.length > 99) {
      kirimGalat(res, 'E-VAL-001', { field: 'saving', pesan: 'Maksimum 99 komponen' })
      return
    }
  } else {
    komponenBaru = savingLama.map((k, i) => ({
      no: i + 1,
      komponen: k.komponen,
      dasar_perhitungan: k.dasar_perhitungan,
      link_data: k.link_data,
      klaim: Number(k.klaim),
    }))
  }

  type InputReal = { aspek: string; target: string | null; sebelum: string | null; sesudah: string | null; capaian: string }
  let realisasiBaru: InputReal[]
  if (body.realisasi !== undefined) {
    if (!Array.isArray(body.realisasi)) {
      kirimGalat(res, 'E-VAL-001', { field: 'realisasi', pesan: 'Harus berupa larik' })
      return
    }
    const salah: string[] = []
    const dipakai = new Set<string>()
    realisasiBaru = (body.realisasi as unknown[]).map((item, i) => {
      const o = (item ?? {}) as Record<string, unknown>
      const aspek = String(o.aspek ?? '').toUpperCase()
      const capaian = String(o.capaian ?? '').toUpperCase()
      const teks = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
      if (!ASPEK_SAH.includes(aspek)) salah.push(`realisasi[${i}].aspek`)
      if (!CAPAIAN_SAH.includes(capaian)) salah.push(`realisasi[${i}].capaian`)
      if (dipakai.has(aspek)) salah.push(`realisasi[${i}].aspek (duplikat)`)
      dipakai.add(aspek)
      return { aspek, target: teks(o.target), sebelum: teks(o.sebelum), sesudah: teks(o.sesudah), capaian }
    })
    if (salah.length > 0) {
      kirimGalat(res, 'E-VAL-001', { field: 'realisasi', salah, aspek_sah: ASPEK_SAH, capaian_sah: CAPAIAN_SAH })
      return
    }
  } else {
    realisasiBaru = realisasiLama.map((r) => ({
      aspek: r.aspek,
      target: r.target,
      sebelum: r.sebelum,
      sesudah: r.sesudah,
      capaian: r.capaian,
    }))
  }

  const klaim = hitungKlaim(
    komponenBaru.map((k) => k.klaim),
    biayaImpl,
    biayaRutin,
  )

  if (aksi === 'KIRIM') {
    const kurang: string[] = []
    const { data: paData } = await supabase.from('penilaian_akhir').select('id').eq('ide_id', ide.id).maybeSingle()
    if (!paData) kurang.push('nilai akhir belum ditetapkan (FR-AKH-003)')
    if (ide.status !== 'SELESAI') kurang.push(`proyek belum SELESAI (status: ${ide.status ?? '—'})`)
    if (!nomorSop) kurang.push('nomor_sop')
    if (realisasiBaru.length === 0) kurang.push('realisasi_target (minimal 1 aspek)')
    for (const r of realisasiBaru) {
      if (!r.sebelum) kurang.push(`realisasi.${r.aspek}.sebelum`)
      if (!r.sesudah) kurang.push(`realisasi.${r.aspek}.sesudah`)
    }
    if (!tanpaSaving) {
      if (komponenBaru.length === 0) kurang.push('saving_komponen (minimal 1) atau tandai tanpa_saving')
      for (const k of komponenBaru) {
        if (!k.link_data) kurang.push(`saving.no${k.no}.link_data`)
      }
    }
    if (kurang.length > 0) {
      kirimGalat(res, 'E-HSL-001', { kurang })
      return
    }
  }

  const sekarang = new Date().toISOString()
  const statusBaru = aksi === 'KIRIM' ? 'DIKIRIM' : (lama?.status ?? 'DRAF')
  const isiLaporan: Record<string, unknown> = {
    ide_id: ide.id,
    status: statusBaru,
    nomor_sop: nomorSop,
    tanpa_saving: tanpaSaving,
    biaya_implementasi: biayaImpl,
    biaya_rutin_tahun1: biayaRutin,
    gross_klaim: klaim.gross_klaim,
    net_klaim: klaim.net_klaim,
  }
  if (aksi === 'KIRIM') {
    isiLaporan.dikirim_oleh = pengguna.id_karyawan
    isiLaporan.dikirim_pada = sekarang
  }

  let lapId: string
  if (lama) {
    const { data: upd, error } = await supabase
      .from('laporan_hasil')
      .update(isiLaporan)
      .eq('id', lama.id)
      .select('id')
      .maybeSingle()
    if (error || !upd) {
      kirimGalat(res, 'E-SRV-001', { pesan: error?.message ?? 'gagal memperbarui laporan' })
      return
    }
    lapId = (upd as { id: string }).id
  } else {
    const { data: ins, error } = await supabase.from('laporan_hasil').insert(isiLaporan).select('id').maybeSingle()
    if (error || !ins) {
      kirimGalat(res, 'E-SRV-001', { pesan: error?.message ?? 'gagal membuat laporan' })
      return
    }
    lapId = (ins as { id: string }).id
  }

  await supabase.from('saving_komponen').delete().eq('laporan_id', lapId)
  if (komponenBaru.length > 0) {
    const { error } = await supabase
      .from('saving_komponen')
      .insert(komponenBaru.map((k) => ({ ...k, laporan_id: lapId })))
    if (error) {
      kirimGalat(res, 'E-SRV-001', { pesan: error.message, laporan_id: lapId })
      return
    }
  }
  await supabase.from('realisasi_target').delete().eq('laporan_id', lapId)
  if (realisasiBaru.length > 0) {
    const { error } = await supabase
      .from('realisasi_target')
      .insert(realisasiBaru.map((r) => ({ ...r, laporan_id: lapId })))
    if (error) {
      kirimGalat(res, 'E-SRV-001', { pesan: error.message, laporan_id: lapId })
      return
    }
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'LAPORAN',
      entitas: 'IDEA CODE',
      entitas_id: ide.idea_code,
      aksi,
      nilai_sebelum: lama
        ? { status: lama.status, nomor_sop: lama.nomor_sop, gross_klaim: lama.gross_klaim, net_klaim: lama.net_klaim }
        : null,
      nilai_sesudah: {
        status: statusBaru,
        nomor_sop: nomorSop,
        tanpa_saving: tanpaSaving,
        biaya_implementasi: biayaImpl,
        biaya_rutin_tahun1: biayaRutin,
        gross_klaim: klaim.gross_klaim,
        net_klaim: klaim.net_klaim,
        jumlah_komponen: komponenBaru.length,
        jumlah_realisasi: realisasiBaru.length,
      },
      req,
    })
  } catch {
    if (lama) {
      await supabase
        .from('laporan_hasil')
        .update({
          status: lama.status,
          nomor_sop: lama.nomor_sop,
          tanpa_saving: lama.tanpa_saving,
          biaya_implementasi: Number(lama.biaya_implementasi),
          biaya_rutin_tahun1: Number(lama.biaya_rutin_tahun1),
          gross_klaim: lama.gross_klaim === null ? null : Number(lama.gross_klaim),
          net_klaim: lama.net_klaim === null ? null : Number(lama.net_klaim),
          dikirim_oleh: lama.dikirim_oleh,
          dikirim_pada: lama.dikirim_pada,
        })
        .eq('id', lapId)
      await supabase.from('saving_komponen').delete().eq('laporan_id', lapId)
      if (savingLama.length > 0) {
        await supabase.from('saving_komponen').insert(
          savingLama.map((k) => ({
            laporan_id: lapId,
            no: k.no,
            komponen: k.komponen,
            dasar_perhitungan: k.dasar_perhitungan,
            link_data: k.link_data,
            klaim: Number(k.klaim),
          })),
        )
      }
      await supabase.from('realisasi_target').delete().eq('laporan_id', lapId)
      if (realisasiLama.length > 0) {
        await supabase.from('realisasi_target').insert(
          realisasiLama.map((r) => ({
            laporan_id: lapId,
            aspek: r.aspek,
            target: r.target,
            sebelum: r.sebelum,
            sesudah: r.sesudah,
            capaian: r.capaian,
          })),
        )
      }
    } else {
      await supabase.from('laporan_hasil').delete().eq('id', lapId)
    }
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, lama ? 200 : 201, {
    ok: true,
    idea_code: ide.idea_code,
    laporan_id: lapId,
    status: statusBaru,
    gross_klaim: klaim.gross_klaim,
    net_klaim: klaim.net_klaim,
    jumlah_komponen: komponenBaru.length,
    jumlah_realisasi: realisasiBaru.length,
    dikirim_pada: aksi === 'KIRIM' ? sekarang : (lama?.dikirim_pada ?? null),
  })
}


export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method === 'GET') {
    await detail(req, res)
    return
  }
  if (req.method === 'POST') {
    await simpan(req, res)
    return
  }
  tolakMetode(res, ['GET', 'POST'])
}
