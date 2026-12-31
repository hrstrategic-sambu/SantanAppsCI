import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import {
  hitungSkorCharter,
  KEPUTUSAN_SAH,
  ringkasAmbangCharter,
  statusSkorCharter,
  tanggalIsoValid,
  type KriteriaCharter,
} from '../../_lib/charter'

/**
 * POST /api/charter/{idea_code}/presentasi — FR-CHT-002/003 (PR-502)
 * Body: { presentasi_ke?, tanggal_presentasi?, skor: [{ kriteria_kode, skor 1–5 }], keputusan, catatan? }.
 * TOTAL SKOR = Σ bobot × skor × 20 (BR-403) → status_skor per ambang BR-404 → keputusan presentasi
 * (DIJADWALKAN/DISETUJUI/REVISI/DITOLAK). Presentasi ke-n terpisah; keputusan terakhir berlaku
 * (BR-405). Audit CHARTER/PRESENTASI.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }

  const pengguna = await wajibIzin(req, res, 'presentasi.nilai')
  if (!pengguna) return

  const ideaCode = kueri(req, 'idea_code')
  if (!ideaCode) {
    kirimGalat(res, 'E-VAL-001', { field: 'idea_code' })
    return
  }

  const supabase = db()
  const { data: ideData } = await supabase
    .from('ide')
    .select('id, idea_code, kategori_project')
    .eq('idea_code', ideaCode)
    .maybeSingle()
  const ide = ideData as { id: string; idea_code: string; kategori_project: string | null } | null
  if (!ide) {
    kirimGalat(res, 'E-VAL-001', { idea_code: ideaCode }, 'IDEA CODE tidak ditemukan')
    return
  }

  const body = badan(req)
  const keputusan = String(body.keputusan ?? '').toUpperCase()
  if (!KEPUTUSAN_SAH.includes(keputusan)) {
    kirimGalat(res, 'E-VAL-001', { field: 'keputusan', sah: KEPUTUSAN_SAH })
    return
  }

  const { data: kriteriaData } = await supabase
    .from('master_kriteria_charter')
    .select('kode, nama, bobot')
    .eq('aktif', true)
    .order('urutan', { ascending: true })
  const kriteria = ((kriteriaData ?? []) as Array<{ kode: string; nama: string; bobot: number | string }>).map(
    (k): KriteriaCharter => ({ kode: k.kode, nama: k.nama, bobot: Number(k.bobot) }),
  )
  if (kriteria.length === 0) {
    kirimGalat(res, 'E-SRV-001', { pesan: 'Master kriteria charter kosong' })
    return
  }

  const { rincian, total, belum, salah } = hitungSkorCharter(kriteria, body.skor)
  if (belum.length > 0 || salah.length > 0) {
    kirimGalat(res, 'E-VAL-001', { field: 'skor', belum_diskor: belum, skor_tidak_sah: salah, rentang: '1–5' })
    return
  }

  const { data: setData } = await supabase
    .from('pengaturan_sistem')
    .select('kunci, nilai')
    .in('kunci', ['charter.ambang_high_potential', 'charter.ambang_standard', 'charter.ambang_revised'])
  const ambang = ringkasAmbangCharter(setData as Array<{ kunci: string; nilai: unknown }>)
  const statusSkor = statusSkorCharter(total, ambang)

  let presentasiKe = Number(body.presentasi_ke)
  if (!Number.isInteger(presentasiKe) || presentasiKe < 1 || presentasiKe > 20) {
    const { data: terakhir } = await supabase
      .from('charter_presentasi')
      .select('presentasi_ke')
      .eq('ide_id', ide.id)
      .order('presentasi_ke', { ascending: false })
      .limit(1)
    presentasiKe = ((terakhir as Array<{ presentasi_ke: number }> | null)?.[0]?.presentasi_ke ?? 0) + 1
    if (presentasiKe > 20) {
      kirimGalat(res, 'E-VAL-001', { field: 'presentasi_ke', pesan: 'Maksimum 20 presentasi' })
      return
    }
  }

  const tanggal = body.tanggal_presentasi
    ? tanggalIsoValid(body.tanggal_presentasi)
    : new Date().toISOString().slice(0, 10)
  if (!tanggal) {
    kirimGalat(res, 'E-VAL-001', { field: 'tanggal_presentasi', format_tanggal: 'YYYY-MM-DD' })
    return
  }

  const catatan = typeof body.catatan === 'string' && body.catatan.trim() ? body.catatan.trim() : null
  const payload = {
    ide_id: ide.id,
    presentasi_ke: presentasiKe,
    tanggal_presentasi: tanggal,
    total_skor: total,
    status_skor: statusSkor,
    keputusan,
    catatan,
    diputuskan_oleh: pengguna.id_karyawan,
    diputuskan_pada: new Date().toISOString(),
  }

  const { data: lamaData } = await supabase
    .from('charter_presentasi')
    .select('id, presentasi_ke, total_skor, status_skor, keputusan, catatan, tanggal_presentasi')
    .eq('ide_id', ide.id)
    .eq('presentasi_ke', presentasiKe)
    .maybeSingle()
  const lama = lamaData as {
    id: string
    total_skor: number | null
    status_skor: string | null
    keputusan: string | null
    catatan: string | null
    tanggal_presentasi: string | null
  } | null

  const { data: tersimpan, error } = await supabase
    .from('charter_presentasi')
    .upsert(payload, { onConflict: 'ide_id,presentasi_ke' })
    .select('id')
    .maybeSingle()
  if (error || !tersimpan) {
    kirimGalat(res, 'E-SRV-001', { pesan: error?.message ?? 'gagal menyimpan presentasi' })
    return
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'CHARTER',
      entitas: 'IDEA CODE',
      entitas_id: ide.idea_code,
      aksi: 'PRESENTASI',
      nilai_sebelum: lama
        ? {
            presentasi_ke: presentasiKe,
            total_skor: lama.total_skor,
            status_skor: lama.status_skor,
            keputusan: lama.keputusan,
          }
        : null,
      nilai_sesudah: {
        presentasi_ke: presentasiKe,
        tanggal_presentasi: tanggal,
        total_skor: total,
        status_skor: statusSkor,
        keputusan,
        rincian: rincian.map((r) => ({ kode: r.kode, skor: r.skor, nilai_pilar: r.nilai_pilar })),
        catatan,
      },
      req,
    })
  } catch {
    if (lama) {
      await supabase
        .from('charter_presentasi')
        .update({
          total_skor: lama.total_skor,
          status_skor: lama.status_skor,
          keputusan: lama.keputusan,
          catatan: lama.catatan,
          tanggal_presentasi: lama.tanggal_presentasi,
        })
        .eq('id', lama.id)
    } else {
      await supabase.from('charter_presentasi').delete().eq('id', (tersimpan as { id: string }).id)
    }
    kirimGalat(res, 'E-AUDIT-001')
    return
  }

  const qccqcp = ide.kategori_project === 'QCC' || ide.kategori_project === 'QCP'
  kirimJson(res, 200, {
    ok: true,
    idea_code: ide.idea_code,
    presentasi_ke: presentasiKe,
    total_skor: total,
    status_skor: statusSkor,
    keputusan,
    rincian: rincian.map((r) => ({
      kode: r.kode,
      nama: r.nama,
      bobot: r.bobot,
      skor: r.skor,
      nilai_pilar: r.nilai_pilar,
    })),
    gerbang_dijalankan: { diperlukan: qccqcp, terbuka: qccqcp && keputusan === 'DISETUJUI' },
  })
}
