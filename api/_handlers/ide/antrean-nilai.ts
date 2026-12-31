import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'

const KOLOM =
  'idea_code, judul, nik, nama_pengusul, unit_usaha, divisi, departemen, tahun_siklus, kategori_project, status, gagal, dikirim_pada, diperbarui_pada, master_karyawan(unit_usaha, divisi, departemen, jabatan, role, peran_ci), ide_penilaian(nilai, status_rekomendasi, hasil_tahap_1, tanggal_dinilai, reviewer_nama)'

interface AtributKaryawan {
  unit_usaha: string | null
  divisi: string | null
  departemen: string | null
  jabatan: string | null
  role: string | null
  peran_ci: string | null
}

interface PenilaianRingkas {
  nilai: number | null
  status_rekomendasi: string
  hasil_tahap_1: string
  tanggal_dinilai: string
  reviewer_nama: string
}

/**
 * GET /api/ide/antrean-nilai — daftar ide untuk PR-303 (Penilaian Ideation).
 * Cakupan departemen diterapkan (FR-RBAC-002); izin `ide.nilai`.
 * Query: cari, unit, status (belum|sudah), ukuran (default 50, maks 1000).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'ide.nilai')
  if (!pengguna) return

  const supabase = db()
  const ukuran = Math.min(1000, Math.max(1, Number(kueri(req, 'ukuran') ?? '50') || 50))
  const statusNilai = (kueri(req, 'status') ?? '').toLowerCase()

  const dasar = supabase.from('ide').select(KOLOM)
  type Kueri = typeof dasar
  let q: Kueri = dasar

  if (!pengguna.cakupan.semua_departemen) {
    const daftar = pengguna.cakupan.departemen
    if (daftar.length === 0) {
      kirimJson(res, 200, { baris: [], total: 0, catatan: 'Cakupan departemen kosong (BR-104)' })
      return
    }
    q = q.in('departemen', daftar) as Kueri
  }

  const unit = kueri(req, 'unit')
  if (unit) q = q.eq('unit_usaha', unit) as Kueri
  const cari = (kueri(req, 'cari') ?? '').replace(/[(),%*]/g, '').trim()
  if (cari) q = q.or(`judul.ilike.%${cari}%,idea_code.ilike.%${cari}%`) as Kueri

  const { data, error } = await q.order('dikirim_pada', { ascending: false }).limit(ukuran)
  if (error) {
    kirimGalat(res, 'E-SRV-001', { pesan: error.message })
    return
  }

  const baris = (data ?? []) as unknown as Array<
    Record<string, unknown> & {
      ide_penilaian: PenilaianRingkas[] | PenilaianRingkas | null
      master_karyawan: AtributKaryawan[] | AtributKaryawan | null
    }
  >
  const keluaran = baris.map((b) => {
    const pen = Array.isArray(b.ide_penilaian) ? b.ide_penilaian[0] : b.ide_penilaian
    const kar = (Array.isArray(b.master_karyawan) ? b.master_karyawan[0] : b.master_karyawan) ?? null
    const { master_karyawan: _abaikan, ...ide } = b
    return {
      ...ide,
      // Atribut organisasi diambil dari master karyawan; nilai snapshot ide dipakai bila master kosong.
      unit_usaha_karyawan: kar?.unit_usaha || String(b.unit_usaha ?? ''),
      divisi_karyawan: kar?.divisi || String(b.divisi ?? ''),
      departemen_karyawan: kar?.departemen || String(b.departemen ?? ''),
      jabatan: kar?.jabatan ?? null,
      role: kar?.role ?? null,
      peran_ci: kar?.peran_ci ?? null,
      ide_penilaian: pen ?? null,
      sudah_dinilai: Boolean(pen),
    }
  })

  const tersaring = keluaran.filter((b) => {
    if (statusNilai === 'belum') return !b.sudah_dinilai
    if (statusNilai === 'sudah') return b.sudah_dinilai
    return true
  })

  kirimJson(res, 200, { baris: tersaring, total: tersaring.length, ukuran })
}
