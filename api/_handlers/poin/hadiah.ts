import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin, wajibSesi } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'

const KOLOM = 'id, kode, nama, poin, stok, batas_per_orang_tahun, link_foto, keterangan, aktif'
const PERAN_KELOLA = ['KOMITE', 'ADMINISTRATOR']

/**
 * /api/poin/hadiah — katalog hadiah (FR-POIN-007, BR-610)
 * GET  → daftar hadiah aktif (semua pengguna); `?semua=true` (termasuk nonaktif) hanya KOMITE/ADMIN.
 * POST → buat / perbarui hadiah berdasarkan `kode` — izin `poin.hadiah.kelola`; audit POIN/HADIAH.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'POST') {
    tolakMetode(res, ['GET', 'POST'])
    return
  }
  const supabase = db()

  if (req.method === 'GET') {
    const pengguna = await wajibSesi(req, res)
    if (!pengguna) return
    const semua = (kueri(req, 'semua') ?? '') === 'true'
    if (semua && !pengguna.peran.some((p) => PERAN_KELOLA.includes(p))) {
      kirimGalat(res, 'E-RBAC-001', { parameter: 'semua' })
      return
    }
    const dasar = supabase.from('katalog_hadiah').select(KOLOM).order('poin', { ascending: true })
    type Kueri = typeof dasar
    let q: Kueri = dasar
    if (!semua) q = q.eq('aktif', true) as Kueri
    const { data, error } = await q
    if (error) {
      kirimGalat(res, 'E-SRV-001', { pesan: error.message })
      return
    }
    kirimJson(res, 200, { baris: data ?? [] })
    return
  }

  const pengguna = await wajibIzin(req, res, 'poin.hadiah.kelola')
  if (!pengguna) return

  const body = badan(req)
  const kode = String(body.kode ?? '').trim().toUpperCase()
  const nama = String(body.nama ?? '').trim()
  const poin = Number(body.poin)
  const stokMentah = body.stok === undefined ? 0 : Number(body.stok)
  const batasMentah = body.batas_per_orang_tahun
  const batas =
    batasMentah === undefined || batasMentah === null || batasMentah === '' ? null : Number(batasMentah)

  const galat: string[] = []
  if (!kode) galat.push('kode wajib')
  if (!nama) galat.push('nama wajib')
  if (!Number.isInteger(poin) || poin <= 0) galat.push('poin harus bilangan bulat > 0')
  if (!Number.isInteger(stokMentah) || stokMentah < 0) galat.push('stok harus bilangan bulat ≥ 0')
  if (batas !== null && (!Number.isInteger(batas) || batas < 0)) galat.push('batas_per_orang_tahun harus bilangan bulat ≥ 0')
  if (galat.length > 0) {
    kirimGalat(res, 'E-VAL-001', { pesan: galat })
    return
  }

  const payload = {
    kode,
    nama,
    poin,
    stok: stokMentah,
    batas_per_orang_tahun: batas,
    link_foto: typeof body.link_foto === 'string' && body.link_foto.trim() ? body.link_foto.trim() : null,
    keterangan: typeof body.keterangan === 'string' && body.keterangan.trim() ? body.keterangan.trim() : null,
    aktif: body.aktif === undefined ? true : Boolean(body.aktif),
  }

  const { data: lamaData } = await supabase.from('katalog_hadiah').select('*').eq('kode', kode).maybeSingle()
  const lama = lamaData as Record<string, unknown> | null

  const { data: tersimpan, error } = await supabase
    .from('katalog_hadiah')
    .upsert(payload, { onConflict: 'kode' })
    .select('id')
    .maybeSingle()
  if (error || !tersimpan) {
    kirimGalat(res, 'E-SRV-001', { pesan: error?.message ?? 'gagal menyimpan hadiah' })
    return
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'POIN',
      entitas: 'HADIAH',
      entitas_id: kode,
      aksi: lama ? 'UBAH' : 'BUAT',
      nilai_sebelum: lama ? { nama: lama.nama, poin: lama.poin, stok: lama.stok, aktif: lama.aktif } : null,
      nilai_sesudah: { nama, poin, stok: stokMentah, batas_per_orang_tahun: batas, aktif: payload.aktif },
      req,
    })
  } catch {
    if (lama) {
      await supabase
        .from('katalog_hadiah')
        .update({
          nama: lama.nama,
          poin: lama.poin,
          stok: lama.stok,
          batas_per_orang_tahun: lama.batas_per_orang_tahun,
          link_foto: lama.link_foto,
          keterangan: lama.keterangan,
          aktif: lama.aktif,
        })
        .eq('kode', kode)
    } else {
      await supabase.from('katalog_hadiah').delete().eq('kode', kode)
    }
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, lama ? 200 : 201, { ok: true, aksi: lama ? 'UBAH' : 'BUAT', kode })
}
