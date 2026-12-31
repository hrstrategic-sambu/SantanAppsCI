import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { tahunSiklusSekarang } from '../../_lib/poin'
import { checksumRekap } from '../../_lib/rekap'

const KOLOM_BATCH =
  'id, tahun_siklus, unit_usaha, versi, checksum, status, jumlah_baris, percobaan, dikirim_oleh, dikirim_pada, status_diperbarui_oleh, status_diperbarui_pada, catatan'
const KOLOM_BARIS = 'id, urutan, nik, nama_lengkap, unit_usaha, kode_kpi, nilai, bobot, target, score, data_pendukung'

interface BarisRekap {
  id: string
  urutan: number
  nik: string
  nama_lengkap: string
  unit_usaha: string
  kode_kpi: string
  nilai: number | string | null
  bobot: number | string
  target: number | string
  score: number | string
  data_pendukung: string | null
}

interface BatchKirim {
  id: string
  tahun_siklus: number
  unit_usaha: string
  versi: number
  checksum: string
  status: string
  jumlah_baris: number
  percobaan: number
  dikirim_oleh: string | null
  dikirim_pada: string | null
  status_diperbarui_oleh: string | null
  status_diperbarui_pada: string | null
  catatan: string | null
}

interface BarisKirim {
  urutan: number
  nik: string
  nama: string
  kode_kpi: string
  nilai: number | null
  bobot: number
  target: number
  score: number
  data_pendukung: string | null
  rekap_baris_id: string
}

/** GET /api/rekap/kirim?tahun= — batch kirim POJS per tahun + rekap FINAL tahun tsb. Izin `rekap.kelola`. */
async function daftar(req: VercelRequest, res: VercelResponse): Promise<void> {
  const pengguna = await wajibIzin(req, res, 'rekap.kelola')
  if (!pengguna) return
  const tahun = Number(kueri(req, 'tahun') ?? tahunSiklusSekarang()) || tahunSiklusSekarang()
  const supabase = db()
  const [batchQ, finalQ] = await Promise.all([
    supabase
      .from('kirim_pojs_batch')
      .select(KOLOM_BATCH)
      .eq('tahun_siklus', tahun)
      .order('unit_usaha', { ascending: true })
      .order('versi', { ascending: false })
      .limit(200),
    supabase
      .from('rekap_proses')
      .select('id, status, jumlah_baris, checksum, difinalkan_pada')
      .eq('tahun_siklus', tahun)
      .eq('status', 'FINAL')
      .maybeSingle(),
  ])
  if (batchQ.error) {
    kirimGalat(res, 'E-SRV-001', { pesan: batchQ.error.message })
    return
  }
  kirimJson(res, 200, { tahun, rekap_final: finalQ.data ?? null, baris: batchQ.data ?? [] })
}

/**
 * POST /api/rekap/kirim — FR-REK-007 / BR-712 / PR-803 (Go-Live): body
 * `{ rekap_id?, tahun?, unit?, versi? }`. Hanya rekap **FINAL** (BR-712). Batch per `UNIT USAHA`;
 * kunci idempotensi `(tahun_siklus, unit_usaha, versi)` — kirim ulang versi sama (checksum sama)
 * tidak menambah baris; payload berubah (checksum beda) → versi baru. Batch baru dibuat
 * `BELUM_DIKIRIM` lalu dikirim → `TERKIRIM` (`percobaan+1`, `dikirim_oleh/pada`,
 * `status_diperbarui_*`). Setiap aksi kirim dicatat `ekspor_log` mode `KIRIM_OTOMATIS` + audit
 * `KIRIM_POJS/KIRIM` (gagal ⇒ batch baru/log dihapus & status dikembalikan). Izin `rekap.kelola`.
 * Catatan: pengiriman HTTP ke POJS belum ada — batch `TERKIRIM` = antrean siap kirim.
 */
async function kirim(req: VercelRequest, res: VercelResponse): Promise<void> {
  const pengguna = await wajibIzin(req, res, 'rekap.kelola')
  if (!pengguna) return
  const body = badan(req)
  const supabase = db()

  const rekapIdDiminta = typeof body.rekap_id === 'string' ? body.rekap_id.trim() : ''
  const kolomRekap = 'id, tahun_siklus, status, jumlah_baris, checksum'
  let rekapMentah: { id: string; tahun_siklus: number; status: string; jumlah_baris: number; checksum: string | null } | null =
    null
  if (rekapIdDiminta) {
    const { data } = await supabase.from('rekap_proses').select(kolomRekap).eq('id', rekapIdDiminta).maybeSingle()
    rekapMentah = (data as typeof rekapMentah) ?? null
    if (!rekapMentah) {
      kirimGalat(res, 'E-VAL-001', { rekap_id: rekapIdDiminta }, 'Rekap tidak ditemukan')
      return
    }
    if (rekapMentah.status !== 'FINAL') {
      kirimGalat(res, 'E-VAL-001', { status: rekapMentah.status }, 'Hanya rekap FINAL yang boleh dikirim ke POJS (BR-712)')
      return
    }
  } else {
    const tahun = Number(body.tahun ?? tahunSiklusSekarang()) || tahunSiklusSekarang()
    const { data } = await supabase
      .from('rekap_proses')
      .select(kolomRekap)
      .eq('tahun_siklus', tahun)
      .eq('status', 'FINAL')
      .maybeSingle()
    rekapMentah = (data as typeof rekapMentah) ?? null
    if (!rekapMentah) {
      kirimGalat(res, 'E-VAL-001', { tahun }, 'Rekap FINAL belum ada — finalisasi di Rekap Capaian CI (BR-712)')
      return
    }
  }
  const rekap = rekapMentah as {
    id: string
    tahun_siklus: number
    status: string
    jumlah_baris: number
    checksum: string | null
  }

  const { data: barisData, error: errBaris } = await supabase
    .from('rekap_baris')
    .select(KOLOM_BARIS)
    .eq('rekap_id', rekap.id)
    .order('urutan', { ascending: true })
    .limit(5000)
  if (errBaris) {
    kirimGalat(res, 'E-SRV-001', { pesan: errBaris.message })
    return
  }
  const baris = (barisData ?? []) as BarisRekap[]
  if (baris.length === 0) {
    kirimGalat(res, 'E-VAL-001', { rekap_id: rekap.id }, 'Rekap tidak memiliki baris untuk dikirim')
    return
  }

  const semuaUnit = [...new Set(baris.map((b) => b.unit_usaha).filter(Boolean))]
  const unitDiminta = typeof body.unit === 'string' ? body.unit.trim() : ''
  if (unitDiminta && !semuaUnit.includes(unitDiminta)) {
    kirimGalat(res, 'E-VAL-001', { field: 'unit', unit: unitDiminta, tersedia: semuaUnit })
    return
  }
  const unitDiproses = unitDiminta ? [unitDiminta] : semuaUnit

  const versiMentah = body.versi
  const versiDiminta =
    versiMentah === undefined || versiMentah === null || String(versiMentah).trim() === '' ? null : Number(versiMentah)
  if (versiDiminta !== null && (!Number.isInteger(versiDiminta) || versiDiminta < 1 || versiDiminta > 999)) {
    kirimGalat(res, 'E-VAL-001', { field: 'versi', pesan: 'Bilangan bulat 1–999' })
    return
  }

  const dibuat: string[] = []
  const dikirimUbah: Array<{
    id: string
    percobaan: number
    dikirim_oleh: string | null
    dikirim_pada: string | null
    status: string
    status_diperbarui_oleh: string | null
    status_diperbarui_pada: string | null
  }> = []
  const logIds: string[] = []
  const hasil: Array<{
    unit_usaha: string
    versi: number
    status: string
    jumlah_baris: number
    checksum: string
    baru: boolean
    dikirim: boolean
  }> = []

  const pulihkan = async (): Promise<void> => {
    if (logIds.length > 0) await supabase.from('ekspor_log').delete().in('id', logIds)
    if (dibuat.length > 0) await supabase.from('kirim_pojs_batch').delete().in('id', dibuat)
    for (const d of dikirimUbah) {
      await supabase
        .from('kirim_pojs_batch')
        .update({
          percobaan: d.percobaan,
          dikirim_oleh: d.dikirim_oleh,
          dikirim_pada: d.dikirim_pada,
          status: d.status,
          status_diperbarui_oleh: d.status_diperbarui_oleh,
          status_diperbarui_pada: d.status_diperbarui_pada,
        })
        .eq('id', d.id)
    }
  }

  for (const unit of unitDiproses) {
    const barisUnit = baris.filter((b) => b.unit_usaha === unit)
    const namaPerNik = new Map<string, string>()
    for (const b of barisUnit) {
      if (!b.nik || !b.nama_lengkap) {
        kirimGalat(res, 'E-REK-001', { nik: b.nik ?? '-', nama: [b.nama_lengkap ?? '-'] })
        return
      }
      const ada = namaPerNik.get(b.nik)
      if (ada && ada !== b.nama_lengkap) {
        kirimGalat(res, 'E-REK-001', { nik: b.nik, nama: [ada, b.nama_lengkap] })
        return
      }
      namaPerNik.set(b.nik, b.nama_lengkap)
      const target = Number(b.target)
      const score = Number(b.score)
      if (!(target > 0) || !(score >= 0 && score <= 10)) {
        kirimGalat(
          res,
          'E-VAL-001',
          { unit, nik: b.nik, kode_kpi: b.kode_kpi },
          'Baris kirim POJS wajib TARGET > 0 dan SCORE 0–10',
        )
        return
      }
    }

    const payload: BarisKirim[] = barisUnit.map((b, i) => ({
      urutan: i + 1,
      nik: b.nik,
      nama: b.nama_lengkap,
      kode_kpi: b.kode_kpi,
      nilai: b.nilai === null ? null : Number(b.nilai),
      bobot: Number(b.bobot),
      target: Number(b.target),
      score: Number(b.score),
      data_pendukung: b.data_pendukung,
      rekap_baris_id: b.id,
    }))
    const checksum = checksumRekap(
      payload.map((p) => [p.nik, p.kode_kpi, p.nilai, p.bobot, p.target, p.score, p.data_pendukung]),
    )

    const { data: batchData } = await supabase
      .from('kirim_pojs_batch')
      .select(KOLOM_BATCH)
      .eq('tahun_siklus', rekap.tahun_siklus)
      .eq('unit_usaha', unit)
      .order('versi', { ascending: false })
    const batches = (batchData ?? []) as BatchKirim[]
    const terakhir = batches[0] ?? null

    let batch: BatchKirim | null = null
    let baru = false
    if (versiDiminta !== null) {
      const ada = batches.find((b) => b.versi === versiDiminta) ?? null
      if (ada && ada.checksum !== checksum) {
        kirimGalat(
          res,
          'E-VAL-001',
          { unit, versi: versiDiminta, checksum_tersimpan: ada.checksum, checksum_baru: checksum },
          'Versi yang diminta sudah dipakai dengan checksum berbeda',
        )
        return
      }
      if (!ada && terakhir && versiDiminta <= terakhir.versi) {
        kirimGalat(
          res,
          'E-VAL-001',
          { unit, versi: versiDiminta, versi_terakhir: terakhir.versi },
          'Versi harus lebih besar dari versi terakhir',
        )
        return
      }
      batch = ada
    } else if (terakhir && terakhir.checksum === checksum) {
      batch = terakhir
    }

    if (!batch) {
      const versiBaru = versiDiminta !== null ? versiDiminta : (terakhir?.versi ?? 0) + 1
      const { data: ins, error: errIns } = await supabase
        .from('kirim_pojs_batch')
        .insert({
          tahun_siklus: rekap.tahun_siklus,
          unit_usaha: unit,
          versi: versiBaru,
          checksum,
          status: 'BELUM_DIKIRIM',
          jumlah_baris: payload.length,
          percobaan: 0,
        })
        .select(KOLOM_BATCH)
        .maybeSingle()
      if (errIns || !ins) {
        await pulihkan()
        kirimGalat(res, 'E-SRV-001', { pesan: errIns?.message ?? 'gagal membuat batch kirim' })
        return
      }
      batch = ins as BatchKirim
      baru = true
      dibuat.push(batch.id)
      for (let i = 0; i < payload.length; i += 500) {
        const potong = payload.slice(i, i + 500).map((p) => ({ ...p, batch_id: batch?.id ?? '' }))
        const { error: errIsi } = await supabase.from('kirim_pojs_baris').insert(potong)
        if (errIsi) {
          await pulihkan()
          kirimGalat(res, 'E-SRV-001', { pesan: errIsi.message })
          return
        }
      }
    }

    const sudahTerkirim = batch.status !== 'BELUM_DIKIRIM'
    let dikirimSekarang = false
    if (!sudahTerkirim) {
      const sekarang = new Date().toISOString()
      const { error: errSend } = await supabase
        .from('kirim_pojs_batch')
        .update({
          status: 'TERKIRIM',
          percobaan: batch.percobaan + 1,
          dikirim_oleh: pengguna.id_karyawan,
          dikirim_pada: sekarang,
          status_diperbarui_oleh: pengguna.id_karyawan,
          status_diperbarui_pada: sekarang,
        })
        .eq('id', batch.id)
        .eq('status', 'BELUM_DIKIRIM')
      if (errSend) {
        await pulihkan()
        kirimGalat(res, 'E-SRV-001', { pesan: errSend.message })
        return
      }
      dikirimSekarang = true
      if (!baru) {
        dikirimUbah.push({
          id: batch.id,
          percobaan: batch.percobaan,
          dikirim_oleh: batch.dikirim_oleh,
          dikirim_pada: batch.dikirim_pada,
          status: batch.status,
          status_diperbarui_oleh: batch.status_diperbarui_oleh,
          status_diperbarui_pada: batch.status_diperbarui_pada,
        })
      }
    }

    if (baru || dikirimSekarang) {
      const { data: logIns, error: errLog } = await supabase
        .from('ekspor_log')
        .insert({
          rekap_id: rekap.id,
          tahun_siklus: rekap.tahun_siklus,
          mode: 'KIRIM_OTOMATIS',
          nama_berkas: null,
          jumlah_baris: payload.length,
          checksum,
          filter: { unit, versi: batch.versi, baru },
          oleh: pengguna.id_karyawan,
          catatan: `status=TERKIRIM; batch=${batch.id}`,
        })
        .select('id')
        .maybeSingle()
      if (errLog || !logIns) {
        await pulihkan()
        kirimGalat(res, 'E-SRV-001', { pesan: errLog?.message ?? 'gagal mencatat log kirim' })
        return
      }
      logIds.push((logIns as { id: string }).id)
    }

    hasil.push({
      unit_usaha: unit,
      versi: batch.versi,
      status: baru || dikirimSekarang ? 'TERKIRIM' : batch.status,
      jumlah_baris: baru ? payload.length : batch.jumlah_baris,
      checksum: batch.checksum,
      baru,
      dikirim: baru || dikirimSekarang,
    })
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'KIRIM_POJS',
      entitas: 'REKAP',
      entitas_id: rekap.id,
      aksi: 'KIRIM',
      nilai_sesudah: {
        tahun_siklus: rekap.tahun_siklus,
        rekap_checksum: rekap.checksum,
        unit: unitDiproses,
        hasil,
      },
      req,
    })
  } catch {
    await pulihkan()
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, {
    ok: true,
    rekap_id: rekap.id,
    tahun_siklus: rekap.tahun_siklus,
    unit_diproses: unitDiproses.length,
    hasil,
  })
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method === 'GET') {
    await daftar(req, res)
    return
  }
  if (req.method === 'POST') {
    await kirim(req, res)
    return
  }
  tolakMetode(res, ['GET', 'POST'])
}
