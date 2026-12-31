import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { tahunSiklusSekarang } from '../../_lib/poin'
import { hitungUsulan } from '../../_lib/poinUsulan'

/**
 * POST /api/poin/terapkan — FR-POIN-008 / BR-611 (persetujuan usulan poin tertinggal)
 * Body: { tahun?, pilih: string[] } (kunci usulan dari `/api/poin/tertinggal`).
 * Server menghitung ulang usulan (tidak memercayai angka dari klien), menyaring `pilih`,
 * lalu menulis baris `buku_poin` jenis MASUK. Izin `poin.koreksi` (KOMITE).
 * Audit POIN/TERAPKAN_POIN; bila audit gagal, baris yang baru ditulis dihapus (kompensasi).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'poin.koreksi')
  if (!pengguna) return

  const body = badan(req)
  const tahun = Number(body.tahun ?? tahunSiklusSekarang()) || tahunSiklusSekarang()
  const pilihMentah = Array.isArray(body.pilih) ? (body.pilih as unknown[]) : []
  const pilih = new Set(pilihMentah.map((x) => String(x)))
  if (pilih.size === 0) {
    kirimGalat(res, 'E-VAL-001', { field: 'pilih' })
    return
  }

  const hasil = await hitungUsulan(tahun)
  const terpilih = hasil.usulan.filter((u) => pilih.has(u.kunci))
  if (terpilih.length === 0) {
    kirimGalat(res, 'E-VAL-001', { field: 'pilih', tersedia: hasil.usulan.length }, 'Tidak ada usulan yang cocok (mungkin sudah tercatat)')
    return
  }

  const supabase = db()
  const baris = terpilih.map((u) => ({
    nik: u.nik,
    nama: u.nama,
    dept: u.dept,
    jenis: 'MASUK',
    sumber: u.sumber,
    kategori: u.kategori,
    peran: u.peran,
    poin: u.poin,
    keterangan: u.keterangan,
    dicatat_oleh: pengguna.id_karyawan,
    tahap: u.tahap,
    ide_id: u.ide_id,
    tahun_siklus: tahun,
  }))

  const idTersimpan: string[] = []
  for (let i = 0; i < baris.length; i += 100) {
    const { data, error } = await supabase
      .from('buku_poin')
      .insert(baris.slice(i, i + 100))
      .select('id')
    if (error) {
      kirimGalat(res, 'E-SRV-001', { pesan: error.message, sudah_tersimpan: idTersimpan.length })
      return
    }
    for (const r of (data ?? []) as Array<{ id: string }>) idTersimpan.push(r.id)
  }

  const totalPoin = terpilih.reduce((acc, u) => acc + u.poin, 0)
  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'POIN',
      entitas: 'TAHUN SIKLUS',
      entitas_id: String(tahun),
      aksi: 'TERAPKAN_POIN',
      nilai_sesudah: {
        jumlah: terpilih.length,
        total_poin: totalPoin,
        kunci: terpilih.map((u) => u.kunci),
        id_mutasi: idTersimpan,
      },
      req,
    })
  } catch {
    // buku_poin append-only → tidak dapat dihapus; kembalikan info agar Komite mencatat koreksi/audit manual.
    kirimGalat(res, 'E-AUDIT-001', { diterapkan: terpilih.length, total_poin: totalPoin, id_mutasi: idTersimpan })
    return
  }

  kirimJson(res, 200, {
    ok: true,
    tahun,
    diterapkan: terpilih.length,
    total_poin: totalPoin,
    id_mutasi: idTersimpan,
  })
}
