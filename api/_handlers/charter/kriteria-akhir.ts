import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'

const KELOMPOK_SAH = ['SS', 'QCC_QCP']
const TAHAP_QCC = ['DEFINE', 'MEASURE', 'ANALYZE', 'IMPROVE', 'CONTROL']

interface BarisLama {
  kode: string
  kelompok: string
  tahap: string
  urutan: number
  nama: string
  bobot: number | string
  aktif: boolean
}

interface ItemKirim {
  kode: string
  tahap: string
  urutan: number
  nama: string
  bobot: number
  panduan: unknown
  aktif: boolean
}

/**
 * POST /api/kriteria/akhir — FR-SET-004 / FR-AKH-001 (PR-105): body
 * `{ kelompok: 'SS' | 'QCC_QCP', items: [{ kode, tahap, urutan?, nama, bobot, panduan?, aktif? }] }`.
 * Mengganti SELURUH item kelompok lewat RPC `simpan_kriteria_akhir` (satu transaksi — trigger
 * Σ bobot BR-406 deferred). Validasi: kode/nama/tahap wajib, tahap QCC_QCP ∈ DMAIC, bobot
 * 0 < b ≤ 1, Σ bobot = 1,00 (±0,0001), kode & urutan tidak ganda. Izin `kriteria.kelola`
 * (KOMITE/ADMINISTRATOR). Audit `KRITERIA/AKHIR_UBAH` (gagal ⇒ keadaan lama dipulihkan).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'kriteria.kelola')
  if (!pengguna) return

  const body = badan(req)
  const kelompok = String(body.kelompok ?? '').trim().toUpperCase()
  if (!KELOMPOK_SAH.includes(kelompok)) {
    kirimGalat(res, 'E-VAL-001', { field: 'kelompok', sah: KELOMPOK_SAH })
    return
  }
  if (!Array.isArray(body.items)) {
    kirimGalat(res, 'E-VAL-001', { field: 'items', pesan: 'Harus berupa larik' })
    return
  }
  const mentah = body.items as unknown[]
  if (mentah.length < 1 || mentah.length > 50) {
    kirimGalat(res, 'E-VAL-001', { field: 'items', pesan: 'Jumlah item harus 1–50' })
    return
  }

  const salah: string[] = []
  const kodeDipakai = new Set<string>()
  const urutanDipakai = new Set<number>()
  const items: ItemKirim[] = []
  let total = 0

  mentah.forEach((it, i) => {
    const o = (it ?? {}) as Record<string, unknown>
    const kode = String(o.kode ?? '').trim().toUpperCase()
    const nama = String(o.nama ?? '').trim()
    const tahap = String(o.tahap ?? '').trim().toUpperCase()
    const bobot = Number(o.bobot)
    const urutanMentah =
      o.urutan === undefined || o.urutan === null || String(o.urutan).trim() === '' ? i + 1 : Number(o.urutan)
    const urutan = Number.isInteger(urutanMentah) ? urutanMentah : Number.NaN

    if (!kode) salah.push(`items[${i}].kode`)
    else if (kodeDipakai.has(kode)) salah.push(`items[${i}].kode duplikat (${kode})`)
    if (!nama) salah.push(`items[${i}].nama`)
    if (!tahap) salah.push(`items[${i}].tahap`)
    else if (kelompok === 'QCC_QCP' && !TAHAP_QCC.includes(tahap)) salah.push(`items[${i}].tahap bukan tahap DMAIC`)
    if (!Number.isFinite(bobot) || bobot <= 0 || bobot > 1) salah.push(`items[${i}].bobot harus > 0 dan ≤ 1`)
    if (!Number.isInteger(urutan) || urutan < 1 || urutan > 99) salah.push(`items[${i}].urutan harus 1–99`)
    else if (urutanDipakai.has(urutan)) salah.push(`items[${i}].urutan duplikat (${urutan})`)

    kodeDipakai.add(kode)
    if (Number.isInteger(urutan)) urutanDipakai.add(urutan)
    total += Number.isFinite(bobot) ? bobot : 0
    items.push({
      kode,
      tahap,
      urutan: Number.isInteger(urutan) ? urutan : i + 1,
      nama,
      bobot: Math.round(bobot * 10000) / 10000,
      panduan: o.panduan ?? null,
      aktif: o.aktif === false ? false : true,
    })
  })

  if (salah.length > 0) {
    kirimGalat(res, 'E-VAL-001', { field: 'items', salah })
    return
  }
  const totalBulat = Math.round(total * 10000) / 10000
  if (Math.abs(totalBulat - 1) > 0.0001) {
    kirimGalat(
      res,
      'E-VAL-001',
      { field: 'bobot', total_bobot: totalBulat },
      `Total BOBOT kriteria akhir harus 1,00 (BR-406); saat ini ${totalBulat}`,
    )
    return
  }

  const supabase = db()
  const { data: lamaData } = await supabase
    .from('master_kriteria_akhir')
    .select('kode, kelompok, tahap, urutan, nama, bobot, aktif')
    .eq('kelompok', kelompok)
    .order('urutan', { ascending: true })
  const lama = (lamaData ?? []) as BarisLama[]

  const { data: hasilRpc, error } = await supabase.rpc('simpan_kriteria_akhir', {
    p_kelompok: kelompok,
    p_items: items,
    p_oleh: pengguna.id_karyawan,
  })
  if (error) {
    kirimGalat(res, 'E-VAL-001', { kelompok }, error.message)
    return
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'KRITERIA',
      entitas: 'KELOMPOK KRITERIA',
      entitas_id: kelompok,
      aksi: 'AKHIR_UBAH',
      nilai_sebelum: {
        jumlah: lama.length,
        items: lama.map((l) => ({
          kode: l.kode,
          tahap: l.tahap,
          urutan: l.urutan,
          nama: l.nama,
          bobot: Number(l.bobot),
          aktif: l.aktif,
        })),
      },
      nilai_sesudah: {
        jumlah: items.length,
        total_bobot: totalBulat,
        items: items.map((i) => ({
          kode: i.kode,
          tahap: i.tahap,
          urutan: i.urutan,
          nama: i.nama,
          bobot: i.bobot,
          aktif: i.aktif,
        })),
      },
      req,
    })
  } catch {
    if (lama.length > 0) {
      await supabase.rpc('simpan_kriteria_akhir', {
        p_kelompok: kelompok,
        p_items: lama.map((l) => ({
          kode: l.kode,
          tahap: l.tahap,
          urutan: l.urutan,
          nama: l.nama,
          bobot: Number(l.bobot),
          aktif: l.aktif,
        })),
        p_oleh: 'rollback-audit',
      })
    } else {
      await supabase.from('master_kriteria_akhir').delete().eq('kelompok', kelompok)
    }
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  kirimJson(res, 200, {
    ok: true,
    kelompok,
    jumlah: typeof hasilRpc === 'number' ? hasilRpc : items.length,
    total_bobot: totalBulat,
  })
}
