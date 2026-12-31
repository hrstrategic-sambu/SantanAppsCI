import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { TRANSISI_PENUKARAN, cariTransisiPenukaran } from '../../_lib/poin'

interface BarisPenukaran {
  id: string
  nomor: string
  nik: string
  nama: string
  hadiah_id: string
  poin: number
  status: string
  diproses_oleh: string | null
  tanggal_proses: string | null
  catatan: string | null
}

/**
 * POST /api/poin/penukaran/status — FR-POIN-007 (BR-609)
 * Body: { id, ke, catatan? }. Transisi: DIAJUKAN → SIAP_DIAMBIL (diproses_oleh) →
 * DISERAHKAN (tanggal_proses + stok hadiah berkurang) atau DIBATALKAN (catatan wajib, poin
 * kembali penuh). Izin `poin.kelola` (KOMITE/ADMINISTRATOR). Audit POIN/UBAH_PENUKARAN.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'poin.kelola')
  if (!pengguna) return

  const body = badan(req)
  const id = typeof body.id === 'string' ? body.id.trim() : ''
  const ke = String(body.ke ?? '').toUpperCase()
  const catatan = typeof body.catatan === 'string' ? body.catatan.trim() : ''
  if (!id || !ke) {
    kirimGalat(res, 'E-VAL-001', { field: ['id', 'ke'] })
    return
  }

  const supabase = db()
  const { data: lamaData } = await supabase
    .from('penukaran_hadiah')
    .select('id, nomor, nik, nama, hadiah_id, poin, status, diproses_oleh, tanggal_proses, catatan')
    .eq('id', id)
    .maybeSingle()
  const lama = lamaData as BarisPenukaran | null
  if (!lama) {
    kirimGalat(res, 'E-VAL-001', { id }, 'Penukaran tidak ditemukan')
    return
  }

  const transisi = cariTransisiPenukaran(lama.status, ke)
  if (!transisi) {
    const diizinkan = TRANSISI_PENUKARAN.filter((t) => t.dari.includes(lama.status)).map((t) => t.ke)
    kirimGalat(res, 'E-VAL-001', { field: 'ke', dari: lama.status, ke, diizinkan }, 'Transisi status penukaran tidak diizinkan')
    return
  }
  if (transisi.butuhCatatan && !catatan) {
    kirimGalat(res, 'E-VAL-001', { field: 'catatan', pesan: 'Catatan wajib untuk pembatalan (BR-609)' })
    return
  }

  // DISERAHKAN: stok hadiah berkurang 1 (dengan pemeriksaan stok).
  let stokLama: number | null = null
  let stokBerkurang = false
  if (ke === 'DISERAHKAN') {
    const { data: hadiahData } = await supabase
      .from('katalog_hadiah')
      .select('id, stok')
      .eq('id', lama.hadiah_id)
      .maybeSingle()
    const hadiah = hadiahData as { id: string; stok: number } | null
    if (!hadiah || Number(hadiah.stok) <= 0) {
      kirimGalat(res, 'E-VAL-001', { field: 'stok', hadiah_id: lama.hadiah_id }, 'Stok hadiah habis')
      return
    }
    stokLama = Number(hadiah.stok)
    const { data: terupdate } = await supabase
      .from('katalog_hadiah')
      .update({ stok: stokLama - 1 })
      .eq('id', lama.hadiah_id)
      .eq('stok', stokLama)
      .select('id')
      .maybeSingle()
    if (!terupdate) {
      kirimGalat(res, 'E-SRV-001', { pesan: 'Stok hadiah berubah bersamaan, coba lagi' })
      return
    }
    stokBerkurang = true
  }

  const sekarang = new Date().toISOString()
  const payload = {
    status: ke,
    diproses_oleh: ke === 'DIBATALKAN' ? lama.diproses_oleh : pengguna.id_karyawan,
    tanggal_proses: ke === 'DISERAHKAN' ? sekarang : lama.tanggal_proses,
    catatan: catatan || lama.catatan,
  }

  const { error } = await supabase.from('penukaran_hadiah').update(payload).eq('id', lama.id)
  if (error) {
    if (stokBerkurang && stokLama !== null) {
      await supabase.from('katalog_hadiah').update({ stok: stokLama }).eq('id', lama.hadiah_id)
    }
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'POIN',
      entitas: 'PENUKARAN',
      entitas_id: lama.nomor,
      aksi: 'UBAH_PENUKARAN',
      nilai_sebelum: { status: lama.status, catatan: lama.catatan },
      nilai_sesudah: { status: ke, catatan: payload.catatan, stok_berkurang: stokBerkurang ? 1 : 0 },
      alasan: catatan || null,
      req,
    })
  } catch {
    await supabase
      .from('penukaran_hadiah')
      .update({
        status: lama.status,
        diproses_oleh: lama.diproses_oleh,
        tanggal_proses: lama.tanggal_proses,
        catatan: lama.catatan,
      })
      .eq('id', lama.id)
    if (stokBerkurang && stokLama !== null) {
      await supabase.from('katalog_hadiah').update({ stok: stokLama }).eq('id', lama.hadiah_id)
    }
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, { ok: true, id: lama.id, nomor: lama.nomor, dari: lama.status, ke })
}
