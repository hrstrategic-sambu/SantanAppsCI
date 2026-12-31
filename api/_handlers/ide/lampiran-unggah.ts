import { randomUUID } from 'node:crypto'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { badan, kirimGalat, kirimJson, tolakMetode } from '../../_lib/http'
import { wajibSesi } from '../../_lib/auth'
import { BUCKET_LAMPIRAN, MAKS_BYTE, MIME_SAH, prefiksLampiranIde } from '../../_lib/ide'

const EKSTENSI: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
}

/**
 * POST /api/ide?action=lampiran-unggah — body `{ nama_berkas, ukuran_byte, tipe_mime }`.
 * Memvalidasi tipe & ukuran (BR-301/BR-808, `E-IDE-002`), lalu membuat signed upload URL ke bucket
 * privat `santan-lampiran` di folder milik pengguna. Berkas diunggah langsung dari peramban ke
 * Storage (tidak melewati batas body Serverless Function); metadata dikirim bersama `POST action=ide`.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibSesi(req, res)
  if (!pengguna) return

  const body = badan(req)
  const nama = String(body.nama_berkas ?? '').trim()
  const ukuran = Number(body.ukuran_byte)
  const mime = String(body.tipe_mime ?? '').toLowerCase()
  if (!nama || !Number.isFinite(ukuran) || ukuran <= 0 || ukuran > MAKS_BYTE || !MIME_SAH.includes(mime)) {
    kirimGalat(res, 'E-IDE-002', { tipe_mime: mime, ukuran_byte: ukuran, maks_byte: MAKS_BYTE, mime_sah: MIME_SAH })
    return
  }

  const path = `${prefiksLampiranIde(pengguna.id_karyawan)}${randomUUID()}${EKSTENSI[mime]}`
  const { data, error } = await db().storage.from(BUCKET_LAMPIRAN).createSignedUploadUrl(path)
  if (error || !data) {
    kirimGalat(res, 'E-SRV-001', { pesan: error?.message ?? 'gagal membuat URL unggah' })
    return
  }

  kirimJson(res, 200, { ok: true, path_storage: data.path ?? path, signed_url: data.signedUrl })
}
