import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { ambilIp, kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'

const BATAS_PER_MENIT = 30
const jendela = new Map<string, { jumlah: number; reset: number }>()

/** Rate limit 30 permintaan/menit/IP (FR-IDE-004). Catatan: per instance lambda. */
function kenaBatas(kunci: string): boolean {
  const sekarang = Date.now()
  const isi = jendela.get(kunci)
  if (!isi || isi.reset < sekarang) {
    if (jendela.size > 2000) {
      for (const [k, v] of jendela) if (v.reset < sekarang) jendela.delete(k)
    }
    jendela.set(kunci, { jumlah: 1, reset: sekarang + 60_000 })
    return false
  }
  isi.jumlah += 1
  return isi.jumlah > BATAS_PER_MENIT
}

type PenilaianRingkas = { hasil_tahap_1: string; status_rekomendasi: string }

function tahapDari(status: string | null, penilaian: PenilaianRingkas | undefined): string {
  if (status) return status
  if (penilaian) return penilaian.hasil_tahap_1 === 'GUGUR' ? 'GUGUR' : 'DINILAI'
  return 'DIAJUKAN'
}

/**
 * GET /api/ide/status?kode=ID-2026-DRP-07  atau  ?nik=20180123 — FR-IDE-004 (publik, BR-302)
 * Menampilkan tahap terkini, rekomendasi, kategori proyek, status tindak lanjut, dan tanggal
 * pembaruan — TANPA data pribadi lain (BR-104). Rate limit 30/menit/IP.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }

  const ip = ambilIp(req) ?? 'tanpa-ip'
  if (kenaBatas(ip)) {
    kirimGalat(res, 'E-VAL-001', { batas: BATAS_PER_MENIT, jendela_detik: 60 }, 'Terlalu banyak permintaan, coba lagi 1 menit')
    return
  }

  const kode = (kueri(req, 'kode') ?? '').trim().toUpperCase()
  const nik = (kueri(req, 'nik') ?? '').trim()
  if (!kode && !nik) {
    kirimGalat(res, 'E-VAL-001', { field: ['kode', 'nik'] })
    return
  }

  const supabase = db()
  const dasar = supabase
    .from('ide')
    .select(
      'idea_code, tahun_siklus, judul, status, kategori_project, gagal, dikirim_pada, diperbarui_pada, ide_penilaian(hasil_tahap_1, status_rekomendasi, nilai, tanggal_dinilai)',
    )
  type Kueri = typeof dasar
  let q: Kueri = dasar

  if (kode) q = q.eq('idea_code', kode).limit(1) as Kueri
  else q = q.eq('nik', nik).order('dikirim_pada', { ascending: false }).limit(30) as Kueri

  const { data, error } = await q
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  const baris = (data ?? []) as Array<{
    idea_code: string
    tahun_siklus: number
    judul: string
    status: string | null
    kategori_project: string | null
    gagal: boolean
    dikirim_pada: string
    diperbarui_pada: string
    ide_penilaian: PenilaianRingkas[] | PenilaianRingkas | null
  }>

  const keluaran = baris.map((b) => {
    const pen = Array.isArray(b.ide_penilaian) ? b.ide_penilaian[0] : b.ide_penilaian ?? undefined
    return {
      idea_code: b.idea_code,
      tahun_siklus: b.tahun_siklus,
      judul: b.judul,
      tahap: tahapDari(b.status, pen ?? undefined),
      status_tindak_lanjut: b.status,
      rekomendasi: pen?.status_rekomendasi ?? null,
      nilai: pen?.nilai ?? null,
      kategori_project: b.kategori_project,
      gagal: b.gagal,
      dikirim_pada: b.dikirim_pada,
      diperbarui_pada: b.diperbarui_pada,
    }
  })

  kirimJson(res, 200, { baris: keluaran, jumlah: keluaran.length })
}
