import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { kelompokUntukKategori, hitungNilaiPanelis, verifikasiPanelis, type SkorKriteria } from '../../_lib/sesi'

interface SesiNilai {
  id: string
  ide_id: string
  jenis: string
  status: string
  ide:
    | { idea_code: string; kategori_project: string | null }
    | Array<{ idea_code: string; kategori_project: string | null }>
    | null
}

/**
 * POST /api/sesi/{id}/nilai — FR-AKH-002 (BR-407): panelis memverifikasi **nama + 4 digit
 * terakhir NIK** lalu mengirim skor 1–5 per kriteria. Sesi harus DIBUKA. `nilai = bobot × skor
 * × 20`; pengiriman ulang oleh panelis yang sama **mengganti** baris yang sama (upsert
 * `sesi_id, sesi_panelis_id, kriteria_kode`). Izin `sesi.nilai` (PANELIS/KOMITE).
 * Audit SESI/NILAI_PANELIS (gagal ⇒ skor sebelumnya dipulihkan).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'sesi.nilai')
  if (!pengguna) return
  const id = (kueri(req, 'id') ?? '').trim()
  if (!id) {
    kirimGalat(res, 'E-VAL-001', { field: 'id' })
    return
  }
  const body = badan(req)
  const nik = String(body.nik ?? '').trim()
  if (!nik) {
    kirimGalat(res, 'E-VAL-001', { field: 'nik' })
    return
  }

  const supabase = db()
  const { data: sesiData } = await supabase
    .from('sesi_penilaian')
    .select('id, ide_id, jenis, status, ide(idea_code, kategori_project)')
    .eq('id', id)
    .maybeSingle()
  if (!sesiData) {
    kirimGalat(res, 'E-VAL-001', { sesi_id: id }, 'Sesi penilaian tidak ditemukan')
    return
  }
  const sesi = sesiData as unknown as SesiNilai
  if (sesi.status !== 'DIBUKA') {
    kirimGalat(res, 'E-VAL-001', { sesi_id: id, status: sesi.status }, 'Sesi belum DIBUKA atau sudah ditutup')
    return
  }
  const ide = (Array.isArray(sesi.ide) ? sesi.ide[0] : sesi.ide) ?? null

  const { data: spData } = await supabase
    .from('sesi_panelis')
    .select('id, nik, nama, hadir')
    .eq('sesi_id', id)
    .eq('nik', nik)
    .maybeSingle()
  const panelis = spData as { id: string; nik: string; nama: string; hadir: boolean } | null
  if (!panelis) {
    kirimGalat(res, 'E-VAL-001', { field: 'nik', nik }, 'Panelis tidak terdaftar pada sesi ini')
    return
  }
  const verif = verifikasiPanelis(panelis, body.pin, body.nama)
  if (!verif.ok) {
    if (verif.alasan === 'PIN') {
      kirimGalat(res, 'E-AUTH-003', { field: 'pin' }, '4 digit terakhir NIK tidak sesuai')
    } else {
      kirimGalat(res, 'E-VAL-001', { field: 'nama' }, 'Nama panelis tidak cocok dengan yang terdaftar')
    }
    return
  }

  let kriteria: SkorKriteria[] = []
  if (sesi.jenis === 'PRESENTASI_CHARTER') {
    const { data } = await supabase
      .from('master_kriteria_charter')
      .select('kode, nama, bobot')
      .eq('aktif', true)
      .order('urutan', { ascending: true })
    kriteria = ((data ?? []) as Array<{ kode: string; nama: string; bobot: number | string }>).map((k) => ({
      kode: k.kode,
      nama: k.nama,
      bobot: Number(k.bobot),
    }))
  } else {
    const kelompok = kelompokUntukKategori(ide?.kategori_project ?? null)
    const { data } = await supabase
      .from('master_kriteria_akhir')
      .select('kode, nama, bobot')
      .eq('aktif', true)
      .eq('kelompok', kelompok)
      .order('urutan', { ascending: true })
    kriteria = ((data ?? []) as Array<{ kode: string; nama: string; bobot: number | string }>).map((k) => ({
      kode: k.kode,
      nama: k.nama,
      bobot: Number(k.bobot),
    }))
  }
  if (kriteria.length === 0) {
    kirimGalat(
      res,
      'E-VAL-001',
      { sesi_id: id, jenis: sesi.jenis },
      'Kriteria belum tersedia — master_kriteria_akhir kosong (isi lewat FR-SET-004)',
    )
    return
  }

  const { baris, total, belum, salah } = hitungNilaiPanelis(kriteria, body.skor)
  if (belum.length > 0 || salah.length > 0) {
    kirimGalat(res, 'E-VAL-001', { field: 'skor', belum_diskor: belum, skor_tidak_sah: salah, rentang: '1–5' })
    return
  }

  // Simpan skor sebelumnya untuk pemulihan bila audit gagal.
  const { data: lamaData } = await supabase
    .from('nilai_panelis')
    .select('kriteria_kode, skor, nilai')
    .eq('sesi_id', id)
    .eq('sesi_panelis_id', panelis.id)
  const lama = (lamaData ?? []) as Array<{ kriteria_kode: string; skor: number; nilai: number }>

  const sekarang = new Date().toISOString()
  const { error } = await supabase.from('nilai_panelis').upsert(
    baris.map((b) => ({
      sesi_id: id,
      sesi_panelis_id: panelis.id,
      kriteria_kode: b.kriteria_kode,
      skor: b.skor,
      nilai: b.nilai,
      dikirim_pada: sekarang,
    })),
    { onConflict: 'sesi_id,sesi_panelis_id,kriteria_kode' },
  )
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }
  if (!panelis.hadir) {
    await supabase.from('sesi_panelis').update({ hadir: true }).eq('id', panelis.id)
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'SESI',
      entitas: 'SESI PENILAIAN',
      entitas_id: id,
      aksi: 'NILAI_PANELIS',
      nilai_sebelum: lama.length > 0 ? { panelis: panelis.nik, skor: lama } : null,
      nilai_sesudah: {
        panelis: panelis.nik,
        nama_panelis: panelis.nama,
        total,
        skor: baris.map((b) => ({ kode: b.kriteria_kode, skor: b.skor, nilai: b.nilai })),
      },
      req,
    })
  } catch {
    const kodeLama = new Set(lama.map((l) => l.kriteria_kode))
    const hapus = baris.map((b) => b.kriteria_kode).filter((k) => !kodeLama.has(k))
    if (hapus.length > 0) {
      await supabase
        .from('nilai_panelis')
        .delete()
        .eq('sesi_id', id)
        .eq('sesi_panelis_id', panelis.id)
        .in('kriteria_kode', hapus)
    }
    if (lama.length > 0) {
      await supabase.from('nilai_panelis').upsert(
        lama.map((l) => ({
          sesi_id: id,
          sesi_panelis_id: panelis.id,
          kriteria_kode: l.kriteria_kode,
          skor: l.skor,
          nilai: l.nilai,
        })),
        { onConflict: 'sesi_id,sesi_panelis_id,kriteria_kode' },
      )
    }
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, {
    ok: true,
    sesi_panelis_id: panelis.id,
    nik: panelis.nik,
    nama: panelis.nama,
    total,
    diganti: lama.length,
    rincian: baris.map((b) => {
      const k = kriteria.find((x) => x.kode === b.kriteria_kode)
      return {
        kriteria_kode: b.kriteria_kode,
        nama: k?.nama ?? b.kriteria_kode,
        bobot: k?.bobot ?? 0,
        skor: b.skor,
        nilai: b.nilai,
      }
    }),
  })
}
