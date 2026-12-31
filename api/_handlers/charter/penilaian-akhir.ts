import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { bandSkorDari } from '../../_lib/poinHitung'
import { kelompokUntukKategori, rataPanelis } from '../../_lib/sesi'

interface IdeAkhir {
  id: string
  idea_code: string
  judul: string
  kategori_project: string | null
  status: string | null
  nik: string
  tahun_siklus: number
}

interface KriteriaAkhir {
  kode: string
  nama: string
  bobot: number
  tahap: string
  urutan: number
}

interface PaBaris {
  id: string
  sesi_id: string | null
  kelompok: string
  nilai_akhir: number | string
  band_poin: string
  ditetapkan_oleh: string
  ditetapkan_pada: string
  catatan: string | null
}

const KOLOM_IDE = 'id, idea_code, judul, kategori_project, status, nik, tahun_siklus'

async function bacaKriteria(
  supabase: ReturnType<typeof db>,
  kelompok: string,
): Promise<KriteriaAkhir[]> {
  const { data } = await supabase
    .from('master_kriteria_akhir')
    .select('kode, nama, bobot, tahap, urutan')
    .eq('aktif', true)
    .eq('kelompok', kelompok)
    .order('urutan', { ascending: true })
  return ((data ?? []) as Array<{ kode: string; nama: string; bobot: number | string; tahap: string; urutan: number }>).map(
    (k) => ({ kode: k.kode, nama: k.nama, bobot: Number(k.bobot), tahap: k.tahap, urutan: k.urutan }),
  )
}

/**
 * GET /api/penilaian-akhir/{idea_code} — FR-AKH-001/FR-AKH-003 (PR-504): kriteria aktif
 * kelompok ide (SS 9 item / QCC-QCP 11 item DMAIC), nilai akhir + rincian item, daftar sesi
 * penilaian akhir, dan rata-rata skor panelis per kriteria. Izin `charter.baca`.
 */
async function detail(req: VercelRequest, res: VercelResponse): Promise<void> {
  const pengguna = await wajibIzin(req, res, 'charter.baca')
  if (!pengguna) return
  const ideaCode = (kueri(req, 'idea_code') ?? '').trim()
  if (!ideaCode) {
    kirimGalat(res, 'E-VAL-001', { field: 'idea_code' })
    return
  }
  const supabase = db()
  const { data: ideData } = await supabase.from('ide').select(KOLOM_IDE).eq('idea_code', ideaCode).maybeSingle()
  const ide = ideData as IdeAkhir | null
  if (!ide) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
    return
  }
  const kelompok = kelompokUntukKategori(ide.kategori_project)
  const kriteria = await bacaKriteria(supabase, kelompok)

  const { data: paData } = await supabase
    .from('penilaian_akhir')
    .select('id, sesi_id, kelompok, nilai_akhir, band_poin, ditetapkan_oleh, ditetapkan_pada, catatan')
    .eq('ide_id', ide.id)
    .maybeSingle()
  const pa = paData as PaBaris | null
  let items: Array<{ kriteria_kode: string; nilai_item: number | string }> = []
  if (pa) {
    const { data } = await supabase
      .from('penilaian_akhir_item')
      .select('kriteria_kode, nilai_item')
      .eq('penilaian_akhir_id', pa.id)
      .order('kriteria_kode', { ascending: true })
    items = (data ?? []) as Array<{ kriteria_kode: string; nilai_item: number | string }>
  }

  const { data: sesiData } = await supabase
    .from('sesi_penilaian')
    .select('id, tanggal, jam, lokasi, status, token')
    .eq('ide_id', ide.id)
    .eq('jenis', 'PENILAIAN_AKHIR')
    .order('tanggal', { ascending: false })
    .limit(10)
  const sesi = (sesiData ?? []) as Array<{ id: string; tanggal: string; status: string }>
  let rata: Record<string, { rata: number; jumlah: number }> = {}
  if (sesi.length > 0) {
    const { data: nilaiData } = await supabase
      .from('nilai_panelis')
      .select('kriteria_kode, nilai, sesi_panelis_id')
      .in(
        'sesi_id',
        sesi.map((s) => s.id),
      )
    rata = rataPanelis((nilaiData ?? []) as Array<{ kriteria_kode: string; nilai: number | string; sesi_panelis_id: string }>)
  }

  kirimJson(res, 200, {
    ide,
    kelompok,
    kriteria,
    kriteria_kosong: kriteria.length === 0,
    penilaian: pa
      ? { ...pa, nilai_akhir: Number(pa.nilai_akhir), items: items.map((i) => ({ ...i, nilai_item: Number(i.nilai_item) })) }
      : null,
    sesi,
    rata_panelis: rata,
  })
}

/**
 * POST /api/penilaian-akhir/{idea_code} — FR-AKH-003 (BR-406, BR-408, BR-409, PR-505):
 * `{ sesi_id?, items?: [{ kriteria_kode, nilai_item 0–100 }], nilai_akhir?, catatan? }`.
 * Semua item kriteria aktif wajib dinilai bila `items` dikirim; `nilai_akhir` default = Σ item.
 * Band poin dari `standar_poin` (BR-408). Syarat: proyek SELESAI dan sesi penilaian akhir
 * dijadwalkan — kecuali nilai akhir sudah ada sebelumnya (BR-409). Izin `penilaian_akhir.kelola`.
 * Audit PENILAIAN_AKHIR/TETAPKAN (gagal ⇒ nilai & item sebelumnya dipulihkan).
 */
async function tetapkan(req: VercelRequest, res: VercelResponse): Promise<void> {
  const pengguna = await wajibIzin(req, res, 'penilaian_akhir.kelola')
  if (!pengguna) return
  const ideaCode = (kueri(req, 'idea_code') ?? '').trim()
  if (!ideaCode) {
    kirimGalat(res, 'E-VAL-001', { field: 'idea_code' })
    return
  }
  const supabase = db()
  const { data: ideData } = await supabase.from('ide').select(KOLOM_IDE).eq('idea_code', ideaCode).maybeSingle()
  const ide = ideData as IdeAkhir | null
  if (!ide) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
    return
  }
  const kelompok = kelompokUntukKategori(ide.kategori_project)
  const kriteria = await bacaKriteria(supabase, kelompok)
  if (kriteria.length === 0) {
    kirimGalat(
      res,
      'E-VAL-001',
      { idea_code: ideaCode, kelompok },
      'Kriteria penilaian akhir belum diisi (master_kriteria_akhir kosong — FR-SET-004)',
    )
    return
  }

  const body = badan(req)
  const { data: paLamaData } = await supabase
    .from('penilaian_akhir')
    .select('id, sesi_id, kelompok, nilai_akhir, band_poin, ditetapkan_oleh, ditetapkan_pada, catatan')
    .eq('ide_id', ide.id)
    .maybeSingle()
  const paLama = paLamaData as PaBaris | null
  let itemsLama: Array<{ kriteria_kode: string; nilai_item: number | string }> = []
  if (paLama) {
    const { data } = await supabase
      .from('penilaian_akhir_item')
      .select('kriteria_kode, nilai_item')
      .eq('penilaian_akhir_id', paLama.id)
    itemsLama = (data ?? []) as Array<{ kriteria_kode: string; nilai_item: number | string }>
  }

  const sesiDiminta = typeof body.sesi_id === 'string' ? body.sesi_id.trim() : ''
  let sesiId: string | null = paLama?.sesi_id ?? null
  if (sesiDiminta) {
    const { data: sesiData } = await supabase
      .from('sesi_penilaian')
      .select('id, ide_id, jenis')
      .eq('id', sesiDiminta)
      .maybeSingle()
    const sesi = sesiData as { id: string; ide_id: string; jenis: string } | null
    if (!sesi || sesi.ide_id !== ide.id || sesi.jenis !== 'PENILAIAN_AKHIR') {
      kirimGalat(res, 'E-VAL-001', { field: 'sesi_id' }, 'Sesi bukan sesi PENILAIAN_AKHIR milik ide ini')
      return
    }
    sesiId = sesi.id
  } else if (!paLama) {
    if (ide.status !== 'SELESAI') {
      kirimGalat(
        res,
        'E-VAL-001',
        { status_proyek: ide.status },
        'Nilai akhir baru dapat ditetapkan setelah proyek SELESAI (FR-AKH-001)',
      )
      return
    }
    const { data: sesiAkhir } = await supabase
      .from('sesi_penilaian')
      .select('id')
      .eq('ide_id', ide.id)
      .eq('jenis', 'PENILAIAN_AKHIR')
      .order('tanggal', { ascending: false })
      .limit(1)
    const s = ((sesiAkhir ?? []) as Array<{ id: string }>)[0]
    if (!s) {
      kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'Sesi penilaian akhir belum dijadwalkan (BR-409)')
      return
    }
    sesiId = s.id
  }

  const itemsMentah = Array.isArray(body.items) ? (body.items as unknown[]) : null
  const itemsBaru: Array<{ kriteria_kode: string; nilai_item: number }> = []
  let nilaiDariItems: number | null = null
  if (itemsMentah) {
    const peta = new Map<string, number>()
    for (const it of itemsMentah) {
      const o = (it ?? {}) as { kriteria_kode?: unknown; nilai_item?: unknown }
      peta.set(String(o.kriteria_kode ?? '').toUpperCase(), Number(o.nilai_item))
    }
    const belum: string[] = []
    const salah: string[] = []
    let total = 0
    for (const k of kriteria) {
      if (!peta.has(k.kode)) {
        belum.push(k.kode)
        continue
      }
      const v = peta.get(k.kode) as number
      if (!Number.isFinite(v) || v < 0 || v > 100) {
        salah.push(k.kode)
        continue
      }
      const bulat = Math.round(v * 100) / 100
      itemsBaru.push({ kriteria_kode: k.kode, nilai_item: bulat })
      total += bulat
    }
    if (belum.length > 0 || salah.length > 0) {
      kirimGalat(res, 'E-VAL-001', { field: 'items', belum_dinilai: belum, nilai_tidak_sah: salah, rentang: '0–100' })
      return
    }
    nilaiDariItems = Math.round(total * 100) / 100
  }

  let nilaiAkhir: number | null = null
  const nilaiMentah = body.nilai_akhir
  if (nilaiMentah !== undefined && nilaiMentah !== null && String(nilaiMentah).trim() !== '') {
    const v = Number(nilaiMentah)
    if (!Number.isFinite(v) || v < 0 || v > 100) {
      kirimGalat(res, 'E-VAL-001', { field: 'nilai_akhir', rentang: '0–100' })
      return
    }
    nilaiAkhir = Math.round(v * 100) / 100
  } else {
    nilaiAkhir = nilaiDariItems
  }
  if (nilaiAkhir === null) {
    kirimGalat(res, 'E-VAL-001', { field: 'nilai_akhir' }, 'Sertakan items kriteria atau nilai_akhir')
    return
  }

  const { data: standar } = await supabase
    .from('standar_poin')
    .select('kunci, nilai')
    .in('kunci', ['band_skor.ambang_tengah', 'band_skor.ambang_tinggi'])
  const petaAmbang: Record<string, number> = {}
  for (const r of (standar ?? []) as Array<{ kunci: string; nilai: unknown }>) petaAmbang[r.kunci] = Number(r.nilai)
  const ambangTengah = Number.isFinite(petaAmbang['band_skor.ambang_tengah']) ? petaAmbang['band_skor.ambang_tengah'] : 70
  const ambangTinggi = Number.isFinite(petaAmbang['band_skor.ambang_tinggi']) ? petaAmbang['band_skor.ambang_tinggi'] : 84.9
  const band = bandSkorDari(nilaiAkhir, ambangTengah, ambangTinggi)

  const catatan = typeof body.catatan === 'string' && body.catatan.trim() ? body.catatan.trim() : null
  const { data: paBaru, error } = await supabase
    .from('penilaian_akhir')
    .upsert(
      {
        ide_id: ide.id,
        sesi_id: sesiId,
        kelompok,
        nilai_akhir: nilaiAkhir,
        band_poin: band,
        ditetapkan_oleh: pengguna.id_karyawan,
        ditetapkan_pada: new Date().toISOString(),
        catatan,
      },
      { onConflict: 'ide_id' },
    )
    .select('id')
    .maybeSingle()
  if (error || !paBaru) {
    kirimGalat(res, 'E-SRV-001', { pesan: error?.message ?? 'gagal menyimpan penilaian akhir' })
    return
  }
  const paId = (paBaru as { id: string }).id

  if (itemsBaru.length > 0) {
    await supabase.from('penilaian_akhir_item').delete().eq('penilaian_akhir_id', paId)
    const { error: errItem } = await supabase
      .from('penilaian_akhir_item')
      .insert(itemsBaru.map((i) => ({ ...i, penilaian_akhir_id: paId })))
    if (errItem) {
      kirimGalat(res, 'E-SRV-001', { pesan: errItem.message, penilaian_akhir_id: paId })
      return
    }
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'PENILAIAN_AKHIR',
      entitas: 'IDEA CODE',
      entitas_id: ide.idea_code,
      aksi: 'TETAPKAN',
      nilai_sebelum: paLama
        ? {
            nilai_akhir: Number(paLama.nilai_akhir),
            band_poin: paLama.band_poin,
            sesi_id: paLama.sesi_id,
            items: itemsLama.map((i) => ({ kode: i.kriteria_kode, nilai: Number(i.nilai_item) })),
          }
        : null,
      nilai_sesudah: {
        kelompok,
        nilai_akhir: nilaiAkhir,
        band_poin: band,
        sesi_id: sesiId,
        jumlah_item: itemsBaru.length,
        items: itemsBaru.map((i) => ({ kode: i.kriteria_kode, nilai: i.nilai_item })),
        catatan,
      },
      req,
    })
  } catch {
    if (paLama) {
      await supabase
        .from('penilaian_akhir')
        .update({
          sesi_id: paLama.sesi_id,
          kelompok: paLama.kelompok,
          nilai_akhir: Number(paLama.nilai_akhir),
          band_poin: paLama.band_poin,
          ditetapkan_oleh: paLama.ditetapkan_oleh,
          ditetapkan_pada: paLama.ditetapkan_pada,
          catatan: paLama.catatan,
        })
        .eq('id', paId)
      await supabase.from('penilaian_akhir_item').delete().eq('penilaian_akhir_id', paId)
      if (itemsLama.length > 0) {
        await supabase
          .from('penilaian_akhir_item')
          .insert(itemsLama.map((i) => ({ penilaian_akhir_id: paId, kriteria_kode: i.kriteria_kode, nilai_item: Number(i.nilai_item) })))
      }
    } else {
      await supabase.from('penilaian_akhir').delete().eq('id', paId)
    }
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, {
    ok: true,
    idea_code: ide.idea_code,
    kelompok,
    sesi_id: sesiId,
    nilai_akhir: nilaiAkhir,
    band_poin: band,
    ambang: { tengah: ambangTengah, tinggi: ambangTinggi },
    jumlah_item: itemsBaru.length,
  })
}


export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method === 'GET') {
    await detail(req, res)
    return
  }
  if (req.method === 'POST') {
    await tetapkan(req, res)
    return
  }
  tolakMetode(res, ['GET', 'POST'])
}
