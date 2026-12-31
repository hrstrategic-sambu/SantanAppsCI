import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { rataPanelis } from '../../_lib/sesi'

interface SesiBa {
  id: string
  ide_id: string
  jenis: string
  tanggal: string
  jam: string | null
  lokasi: string | null
  status: string
  ide:
    | { idea_code: string; judul: string; kategori_project: string | null }
    | Array<{ idea_code: string; judul: string; kategori_project: string | null }>
    | null
}

const KOLOM_BA = 'id, sesi_id, ide_id, nomor, hasil, path_storage, dibuat_oleh, dibuat_pada'

async function bacaSesi(supabase: ReturnType<typeof db>, sesiId: string): Promise<SesiBa | null> {
  const { data } = await supabase
    .from('sesi_penilaian')
    .select('id, ide_id, jenis, tanggal, jam, lokasi, status, ide(idea_code, judul, kategori_project)')
    .eq('id', sesiId)
    .maybeSingle()
  return (data as unknown as SesiBa | null) ?? null
}

/** GET /api/berita-acara/{sesi_id} — sesi + panelis + skor panelis + berita acara (bila ada). Izin `charter.baca`. */
async function detail(req: VercelRequest, res: VercelResponse, sesiId: string): Promise<void> {
  const pengguna = await wajibIzin(req, res, 'charter.baca')
  if (!pengguna) return
  const supabase = db()
  const sesi = await bacaSesi(supabase, sesiId)
  if (!sesi) {
    kirimGalat(res, 'E-VAL-001', { sesi_id: sesiId }, 'Sesi penilaian tidak ditemukan')
    return
  }
  const [panelisQ, nilaiQ, baQ] = await Promise.all([
    supabase
      .from('sesi_panelis')
      .select('id, nik, nama, urutan, hadir')
      .eq('sesi_id', sesiId)
      .order('urutan', { ascending: true }),
    supabase.from('nilai_panelis').select('sesi_panelis_id, kriteria_kode, skor, nilai').eq('sesi_id', sesiId),
    supabase.from('berita_acara').select(KOLOM_BA).eq('sesi_id', sesiId).maybeSingle(),
  ])
  if (panelisQ.error || nilaiQ.error || baQ.error) {
    kirimGalat(res, 'E-SRV-001', {
      pesan: panelisQ.error?.message ?? nilaiQ.error?.message ?? baQ.error?.message ?? 'gagal memuat berita acara',
    })
    return
  }
  const nilai = (nilaiQ.data ?? []) as Array<{ kriteria_kode: string; nilai: number | string; sesi_panelis_id: string }>
  kirimJson(res, 200, {
    sesi: { ...sesi, ide: Array.isArray(sesi.ide) ? (sesi.ide[0] ?? null) : sesi.ide },
    panelis: panelisQ.data ?? [],
    nilai: nilaiQ.data ?? [],
    rata: rataPanelis(nilai),
    berita_acara: baQ.data ?? null,
  })
}

/**
 * POST /api/berita-acara/{sesi_id} — FR-AKH-004 (BR-410): `{ hasil? }`. Satu berita acara per
 * sesi; `hasil` kosong → disusun server dari panelis + hasil resmi. Nomor `BA/<tahun>/<8 id sesi>`.
 * Izin `berita_acara.kelola` (KOMITE/ADMINISTRATOR). Audit BERITA_ACARA/BUAT (gagal ⇒ dihapus).
 */
async function buat(req: VercelRequest, res: VercelResponse, sesiId: string): Promise<void> {
  const pengguna = await wajibIzin(req, res, 'berita_acara.kelola')
  if (!pengguna) return
  const supabase = db()
  const sesi = await bacaSesi(supabase, sesiId)
  if (!sesi) {
    kirimGalat(res, 'E-VAL-001', { sesi_id: sesiId }, 'Sesi penilaian tidak ditemukan')
    return
  }
  const ide = Array.isArray(sesi.ide) ? (sesi.ide[0] ?? null) : sesi.ide

  const { data: sudah } = await supabase.from('berita_acara').select('id, nomor').eq('sesi_id', sesiId).maybeSingle()
  if (sudah) {
    kirimGalat(
      res,
      'E-VAL-001',
      { sesi_id: sesiId, nomor: (sudah as { nomor: string }).nomor },
      'Berita acara sesi ini sudah ada',
    )
    return
  }

  const [panelisQ, nilaiQ] = await Promise.all([
    supabase.from('sesi_panelis').select('id, nik, nama, hadir').eq('sesi_id', sesiId).order('urutan', { ascending: true }),
    supabase.from('nilai_panelis').select('sesi_panelis_id, kriteria_kode, nilai').eq('sesi_id', sesiId),
  ])
  if (panelisQ.error || nilaiQ.error) {
    kirimGalat(res, 'E-SRV-001', { pesan: panelisQ.error?.message ?? nilaiQ.error?.message ?? 'gagal' })
    return
  }
  const panelis = (panelisQ.data ?? []) as Array<{ id: string; nik: string; nama: string; hadir: boolean }>
  const nilai = (nilaiQ.data ?? []) as Array<{ sesi_panelis_id: string; kriteria_kode: string; nilai: number | string }>

  const totalPerPanelis = new Map<string, number>()
  for (const n of nilai) {
    totalPerPanelis.set(n.sesi_panelis_id, (totalPerPanelis.get(n.sesi_panelis_id) ?? 0) + Number(n.nilai))
  }
  const totalPanelis = [...totalPerPanelis.values()]
  const rataTotal =
    totalPanelis.length > 0
      ? Math.round((totalPanelis.reduce((a, b) => a + b, 0) / totalPanelis.length) * 100) / 100
      : null
  const hadir = panelis.filter((p) => p.hadir).length

  let hasilResmi = ''
  if (sesi.jenis === 'PRESENTASI_CHARTER') {
    const { data: prData } = await supabase
      .from('charter_presentasi')
      .select('presentasi_ke, total_skor, status_skor, keputusan')
      .eq('ide_id', sesi.ide_id)
      .order('presentasi_ke', { ascending: false })
      .limit(1)
    const pr = ((prData ?? []) as Array<{
      presentasi_ke: number
      total_skor: number | null
      status_skor: string | null
      keputusan: string | null
    }>)[0]
    if (pr) {
      hasilResmi =
        `Presentasi ke-${pr.presentasi_ke}: TOTAL SKOR ${pr.total_skor ?? '—'} (${pr.status_skor ?? '—'}), ` +
        `keputusan ${pr.keputusan ?? '—'}.`
    }
  } else {
    const { data: paData } = await supabase
      .from('penilaian_akhir')
      .select('nilai_akhir, band_poin')
      .eq('ide_id', sesi.ide_id)
      .maybeSingle()
    const pa = paData as { nilai_akhir: number | string; band_poin: string } | null
    if (pa) hasilResmi = `Nilai akhir ${Number(pa.nilai_akhir)} — band poin ${pa.band_poin}.`
  }

  const hasilDiminta = typeof badan(req).hasil === 'string' ? String(badan(req).hasil).trim() : ''
  const hasilOtomatis =
    `Berita acara sesi ${sesi.jenis} untuk ${ide?.idea_code ?? '-'} — ${ide?.judul ?? '-'}, tanggal ${sesi.tanggal}.` +
    ` Panelis terdaftar ${panelis.length} (hadir ${hadir}). Rata-rata skor panelis ${rataTotal ?? '—'}.` +
    (hasilResmi ? ` ${hasilResmi}` : '')
  const hasil = hasilDiminta || hasilOtomatis
  const nomor = `BA/${String(sesi.tanggal).slice(0, 4)}/${sesiId.slice(0, 8).toUpperCase()}`

  const { data: baru, error } = await supabase
    .from('berita_acara')
    .insert({ sesi_id: sesiId, ide_id: sesi.ide_id, nomor, hasil, dibuat_oleh: pengguna.id_karyawan })
    .select('id')
    .maybeSingle()
  if (error || !baru) {
    kirimGalat(res, 'E-SRV-001', { pesan: error?.message ?? 'gagal membuat berita acara' })
    return
  }
  const baId = (baru as { id: string }).id

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'BERITA_ACARA',
      entitas: 'SESI PENILAIAN',
      entitas_id: sesiId,
      aksi: 'BUAT',
      nilai_sesudah: {
        berita_acara_id: baId,
        nomor,
        hasil,
        jenis: sesi.jenis,
        rata_total: rataTotal,
        hadir,
        panelis: panelis.length,
      },
      req,
    })
  } catch {
    await supabase.from('berita_acara').delete().eq('id', baId)
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 201, {
    ok: true,
    id: baId,
    nomor,
    hasil,
    path_storage: null,
    catatan: 'Metadata berita acara tersimpan; berkas PDF di santan-lampiran belum dibuat server.',
  })
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const sesiId = (kueri(req, 'sesi_id') ?? '').trim()
  if (!sesiId) {
    kirimGalat(res, 'E-VAL-001', { field: 'sesi_id' })
    return
  }
  if (req.method === 'GET') {
    await detail(req, res, sesiId)
    return
  }
  if (req.method === 'POST') {
    await buat(req, res, sesiId)
    return
  }
  tolakMetode(res, ['GET', 'POST'])
}
