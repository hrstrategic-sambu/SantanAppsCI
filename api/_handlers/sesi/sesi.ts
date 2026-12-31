import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { tanggalIsoValid } from '../../_lib/charter'
import { JENIS_SESI, buatTokenSesi, jamValid } from '../../_lib/sesi'

const KOLOM_SESI =
  'id, ide_id, jenis, tanggal, jam, lokasi, token, status, dijadwalkan_oleh, dijadwalkan_pada, dibuka_pada, ditutup_pada'

/** GET /api/sesi[?ide=<IDEA CODE>&jenis=&status=] — daftar sesi penilaian (FR-AKH-002). Izin `sesi.baca`. */
async function daftar(req: VercelRequest, res: VercelResponse): Promise<void> {
  const pengguna = await wajibIzin(req, res, 'sesi.baca')
  if (!pengguna) return
  const supabase = db()
  const ideaCode = (kueri(req, 'ide') ?? '').trim()
  const jenis = (kueri(req, 'jenis') ?? '').trim().toUpperCase()
  const status = (kueri(req, 'status') ?? '').trim().toUpperCase()

  let ideId: string | null = null
  if (ideaCode) {
    const { data: ide } = await supabase.from('ide').select('id').eq('idea_code', ideaCode).maybeSingle()
    if (!ide) {
      kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
      return
    }
    ideId = (ide as { id: string }).id
  }

  let q = supabase
    .from('sesi_penilaian')
    .select(`${KOLOM_SESI}, ide(idea_code, judul, kategori_project, status), sesi_panelis(count)`)
    .order('tanggal', { ascending: false })
    .order('dijadwalkan_pada', { ascending: false })
    .limit(100)
  if (ideId) q = q.eq('ide_id', ideId)
  if (jenis) q = q.eq('jenis', jenis)
  if (status) q = q.eq('status', status)

  const { data, error } = await q
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }
  kirimJson(res, 200, { baris: data ?? [] })
}

/**
 * POST /api/sesi — jadwalkan sesi panelis (FR-AKH-002, BR-407): `{ idea_code, jenis, tanggal,
 * jam?, lokasi?, panelis?: [{ nik }] }` → token acak server. Sesi `PENILAIAN_AKHIR` hanya untuk
 * proyek berstatus SELESAI (FR-AKH-001). Izin `sesi.kelola` (KOMITE/ADMINISTRATOR).
 * Audit `SESI/JADWALKAN` (gagal ⇒ sesi dihapus).
 */
async function jadwalkan(req: VercelRequest, res: VercelResponse): Promise<void> {
  const pengguna = await wajibIzin(req, res, 'sesi.kelola')
  if (!pengguna) return
  const body = badan(req)
  const ideaCode = String(body.idea_code ?? '').trim()
  const jenis = String(body.jenis ?? '').toUpperCase()
  if (!ideaCode) {
    kirimGalat(res, 'E-VAL-001', { field: 'idea_code' })
    return
  }
  if (!(JENIS_SESI as readonly string[]).includes(jenis)) {
    kirimGalat(res, 'E-VAL-001', { field: 'jenis', sah: JENIS_SESI })
    return
  }
  const tanggal = tanggalIsoValid(body.tanggal)
  if (!tanggal) {
    kirimGalat(res, 'E-VAL-001', { field: 'tanggal', format_tanggal: 'YYYY-MM-DD' })
    return
  }
  const jam = jamValid(body.jam)
  if (!jam.sah) {
    kirimGalat(res, 'E-VAL-001', { field: 'jam', format: 'HH:MM' })
    return
  }
  const lokasi = typeof body.lokasi === 'string' && body.lokasi.trim() ? body.lokasi.trim().slice(0, 255) : null

  const supabase = db()
  const { data: ideData } = await supabase
    .from('ide')
    .select('id, idea_code, judul, kategori_project, status')
    .eq('idea_code', ideaCode)
    .maybeSingle()
  const ide = ideData as { id: string; idea_code: string; judul: string; kategori_project: string | null; status: string | null } | null
  if (!ide) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
    return
  }
  if (jenis === 'PENILAIAN_AKHIR' && ide.status !== 'SELESAI') {
    kirimGalat(
      res,
      'E-VAL-001',
      { field: 'jenis', status_proyek: ide.status },
      'Sesi penilaian akhir hanya untuk proyek berstatus SELESAI (FR-AKH-001)',
    )
    return
  }

  const niks = [
    ...new Set(
      (Array.isArray(body.panelis) ? (body.panelis as unknown[]) : [])
        .map((p) => String((p as { nik?: unknown })?.nik ?? (typeof p === 'string' ? p : '')).trim())
        .filter(Boolean),
    ),
  ]

  const daftarPanelis: Array<{ nik: string; nama: string }> = []
  if (niks.length > 0) {
    const { data: karyawan } = await supabase
      .from('master_karyawan')
      .select('id_karyawan, nama, aktif')
      .in('id_karyawan', niks)
    const peta = new Map(
      ((karyawan ?? []) as Array<{ id_karyawan: string; nama: string; aktif: boolean }>).map((k) => [k.id_karyawan, k]),
    )
    const hilang = niks.filter((n) => !peta.has(n))
    if (hilang.length > 0) {
      kirimGalat(res, 'E-VAL-001', { field: 'panelis', nik_tidak_ditemukan: hilang })
      return
    }
    const nonaktif = niks.filter((n) => peta.get(n)?.aktif === false)
    if (nonaktif.length > 0) {
      kirimGalat(res, 'E-VAL-001', { field: 'panelis', nik_nonaktif: nonaktif })
      return
    }
    for (const nik of niks) daftarPanelis.push({ nik, nama: peta.get(nik)?.nama ?? '' })
  }

  const token = buatTokenSesi()
  const { data: sesiData, error: errSesi } = await supabase
    .from('sesi_penilaian')
    .insert({
      ide_id: ide.id,
      jenis,
      tanggal,
      jam: jam.jam,
      lokasi,
      token,
      status: 'TERJADWAL',
      dijadwalkan_oleh: pengguna.id_karyawan,
    })
    .select('id')
    .maybeSingle()
  if (errSesi || !sesiData) {
    kirimGalat(res, 'E-SRV-001', { pesan: errSesi?.message ?? 'gagal membuat sesi' })
    return
  }
  const sesiId = (sesiData as { id: string }).id

  if (daftarPanelis.length > 0) {
    const { error: errPanelis } = await supabase
      .from('sesi_panelis')
      .insert(daftarPanelis.map((p, i) => ({ sesi_id: sesiId, nik: p.nik, nama: p.nama, urutan: i + 1 })))
    if (errPanelis) {
      await supabase.from('sesi_penilaian').delete().eq('id', sesiId)
      kirimGalat(res, 'E-SRV-001', { pesan: errPanelis.message })
      return
    }
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'SESI',
      entitas: 'SESI PENILAIAN',
      entitas_id: sesiId,
      aksi: 'JADWALKAN',
      nilai_sesudah: {
        idea_code: ide.idea_code,
        jenis,
        tanggal,
        jam: jam.jam,
        lokasi,
        panelis: daftarPanelis.map((p) => p.nik),
      },
      req,
    })
  } catch {
    await supabase.from('sesi_penilaian').delete().eq('id', sesiId)
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 201, {
    ok: true,
    id: sesiId,
    idea_code: ide.idea_code,
    jenis,
    tanggal,
    jam: jam.jam,
    lokasi,
    token,
    status: 'TERJADWAL',
    panelis: daftarPanelis,
    jumlah_panelis: daftarPanelis.length,
  })
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method === 'GET') {
    await daftar(req, res)
    return
  }
  if (req.method === 'POST') {
    await jadwalkan(req, res)
    return
  }
  tolakMetode(res, ['GET', 'POST'])
}
