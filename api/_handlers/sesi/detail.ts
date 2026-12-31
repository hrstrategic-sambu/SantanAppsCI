import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { kelompokUntukKategori, rataPanelis } from '../../_lib/sesi'

interface IdeRingkas {
  idea_code: string
  judul: string
  kategori_project: string | null
  status: string | null
  nik: string | null
}

interface SesiBaris {
  id: string
  ide_id: string
  jenis: string
  tanggal: string
  jam: string | null
  lokasi: string | null
  token: string
  status: string
  dijadwalkan_oleh: string
  dijadwalkan_pada: string
  dibuka_pada: string | null
  ditutup_pada: string | null
  ide: IdeRingkas | IdeRingkas[] | null
}

/**
 * GET /api/sesi/{id} — detail sesi penilaian (FR-AKH-002): sesi + ide + panelis + skor panelis
 * + kriteria aktif (5 pilar charter atau item penilaian akhir sesuai kelompok) + berita acara.
 * Izin `sesi.baca`.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'sesi.baca')
  if (!pengguna) return
  const id = (kueri(req, 'id') ?? '').trim()
  if (!id) {
    kirimGalat(res, 'E-VAL-001', { field: 'id' })
    return
  }

  const supabase = db()
  const { data: sesiData, error } = await supabase
    .from('sesi_penilaian')
    .select(
      'id, ide_id, jenis, tanggal, jam, lokasi, token, status, dijadwalkan_oleh, dijadwalkan_pada, dibuka_pada, ditutup_pada, ide(idea_code, judul, kategori_project, status, nik)',
    )
    .eq('id', id)
    .maybeSingle()
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }
  if (!sesiData) {
    kirimGalat(res, 'E-VAL-001', { sesi_id: id }, 'Sesi penilaian tidak ditemukan')
    return
  }
  const sesiMentah = sesiData as unknown as SesiBaris
  const ide = (Array.isArray(sesiMentah.ide) ? sesiMentah.ide[0] : sesiMentah.ide) ?? null

  const [panelisQ, nilaiQ, baQ] = await Promise.all([
    supabase
      .from('sesi_panelis')
      .select('id, sesi_id, nik, nama, urutan, hadir, tanda_tangan_path')
      .eq('sesi_id', id)
      .order('urutan', { ascending: true }),
    supabase
      .from('nilai_panelis')
      .select('id, sesi_id, sesi_panelis_id, kriteria_kode, skor, nilai, dikirim_pada')
      .eq('sesi_id', id)
      .order('kriteria_kode', { ascending: true }),
    supabase
      .from('berita_acara')
      .select('id, sesi_id, ide_id, nomor, hasil, path_storage, dibuat_oleh, dibuat_pada')
      .eq('sesi_id', id)
      .maybeSingle(),
  ])
  if (panelisQ.error || nilaiQ.error || baQ.error) {
    kirimGalat(res, 'E-SRV-001', {
      pesan: panelisQ.error?.message ?? nilaiQ.error?.message ?? baQ.error?.message ?? 'gagal memuat sesi',
    })
    return
  }

  const jenis = String(sesiMentah.jenis)
  let kriteria: Array<{ kode: string; nama: string; bobot: number; urutan: number; tahap?: string }> = []
  if (jenis === 'PRESENTASI_CHARTER') {
    const { data, error: errK } = await supabase
      .from('master_kriteria_charter')
      .select('kode, nama, bobot, urutan')
      .eq('aktif', true)
      .order('urutan', { ascending: true })
    if (errK) {
      kirimGalat(res, 'E-SRV-001', { pesan: errK.message })
      return
    }
    kriteria = ((data ?? []) as Array<{ kode: string; nama: string; bobot: number | string; urutan: number }>).map((k) => ({
      kode: k.kode,
      nama: k.nama,
      bobot: Number(k.bobot),
      urutan: k.urutan,
    }))
  } else {
    const kelompok = kelompokUntukKategori(ide?.kategori_project ?? null)
    const { data, error: errK } = await supabase
      .from('master_kriteria_akhir')
      .select('kode, nama, bobot, tahap, urutan')
      .eq('aktif', true)
      .eq('kelompok', kelompok)
      .order('urutan', { ascending: true })
    if (errK) {
      kirimGalat(res, 'E-SRV-001', { pesan: errK.message })
      return
    }
    kriteria = ((data ?? []) as Array<{ kode: string; nama: string; bobot: number | string; urutan: number; tahap: string }>).map(
      (k) => ({ kode: k.kode, nama: k.nama, bobot: Number(k.bobot), urutan: k.urutan, tahap: k.tahap }),
    )
  }

  const nilai = (nilaiQ.data ?? []) as Array<{ kriteria_kode: string; nilai: number | string; sesi_panelis_id: string }>

  kirimJson(res, 200, {
    sesi: { ...sesiMentah, ide },
    panelis: panelisQ.data ?? [],
    nilai: nilaiQ.data ?? [],
    kriteria,
    kriteria_kosong: jenis !== 'PRESENTASI_CHARTER' && kriteria.length === 0,
    rata: rataPanelis(nilai),
    berita_acara: baQ.data ?? null,
  })
}
