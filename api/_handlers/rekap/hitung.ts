import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, badan, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { catatAudit } from '../../_lib/audit'
import { tahunSiklusSekarang } from '../../_lib/poin'
import { checksumRekap, formatDataPendukung, hitungScore, progresDariStatus, type ProyekPendukung } from '../../_lib/rekap'

interface Karyawan {
  id_karyawan: string
  nama: string
  unit_usaha: string
  divisi: string
  departemen: string
  peran_ci: string | null
  aktif: boolean
}

interface Kpi {
  kode: string
  peran: string
  definisi_peran: string
  indikator_penilaian: string
  definisi: string
  bobot: number | string
  target_default: number | string
  satuan: string
  metode_pengukuran: string
  formula: string
  formula_jenis: string
  urutan: number
}

interface IdeRekap {
  id: string
  nik: string
  judul: string
  kategori_project: string | null
  status: string | null
  ide_tim: Array<{ nik: string }> | null
}

/**
 * POST /api/rekap/hitung — FR-REK-003 (PR-801): `rekap_proses` (DRAF) + `rekap_baris` per
 * (NIK, KODE KPI) untuk karyawan aktif. NILAI per METODE PENGUKURAN (FR-REK-002): yang datanya
 * tersedia dihitung (NON1-3 / NON2-3 = jumlah ide diajukan); KODE lain `NILAI = "-"` &
 * `SCORE = 0` (BR-703). Izin `rekap.kelola`.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    tolakMetode(res, ['POST'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'rekap.kelola')
  if (!pengguna) return

  const body = badan(req)
  const tahun = Number(body.tahun ?? tahunSiklusSekarang()) || tahunSiklusSekarang()
  if (!Number.isInteger(tahun) || tahun < 2020 || tahun > 2100) {
    kirimGalat(res, 'E-VAL-001', { field: 'tahun' })
    return
  }

  const supabase = db()
  const [masterData, kpiData, ideData] = await Promise.all([
    supabase
      .from('master_karyawan')
      .select('id_karyawan, nama, unit_usaha, divisi, departemen, peran_ci, aktif')
      .eq('aktif', true)
      .order('nama', { ascending: true }),
    supabase
      .from('master_kpi')
      .select('kode, peran, definisi_peran, indikator_penilaian, definisi, bobot, target_default, satuan, metode_pengukuran, formula, formula_jenis, urutan')
      .eq('aktif', true)
      .order('urutan', { ascending: true }),
    supabase.from('ide').select('id, nik, judul, kategori_project, status, ide_tim(nik)').eq('tahun_siklus', tahun),
  ])
  if (masterData.error || kpiData.error || ideData.error) {
    kirimGalat(res, 'E-SRV-001', {
      pesan: masterData.error?.message ?? kpiData.error?.message ?? ideData.error?.message ?? 'gagal memuat data',
    })
    return
  }

  const karyawan = (masterData.data ?? []) as Karyawan[]
  const kpi = (kpiData.data ?? []) as Kpi[]
  const ide = (ideData.data ?? []) as IdeRekap[]

  const jumlahIde = new Map<string, number>()
  const proyekPerNik = new Map<string, ProyekPendukung[]>()
  for (const i of ide) {
    jumlahIde.set(i.nik, (jumlahIde.get(i.nik) ?? 0) + 1)
    const { fase, progres } = progresDariStatus(i.status)
    const pendukung: ProyekPendukung = { judul: i.judul, kategori: i.kategori_project, fase, progres, saving: null }
    const terlibat = new Set<string>([i.nik, ...(i.ide_tim ?? []).map((t) => t.nik)])
    for (const nik of terlibat) {
      const arr = proyekPerNik.get(nik) ?? []
      if (arr.length < 10) arr.push(pendukung)
      proyekPerNik.set(nik, arr)
    }
  }

  const hitungNilai = (kodeKpi: string, jumlahIdeNik: number): number | null => {
    if (kodeKpi === 'NON1-3' || kodeKpi === 'NON2-3') return jumlahIdeNik
    return null
  }

  const potongan: Record<string, unknown>[] = []
  let urutan = 0
  let jumlahKaryawan = 0

  for (const k of karyawan) {
    const peran = k.peran_ci ?? 'NON1'
    const kpiPeran = kpi.filter((m) => m.peran === peran)
    if (kpiPeran.length === 0) continue
    jumlahKaryawan += 1

    const jumlahIdeNik = jumlahIde.get(k.id_karyawan) ?? 0
    const dp = formatDataPendukung(proyekPerNik.get(k.id_karyawan) ?? [])
    const skorBaris: number[] = []
    const barisKaryawan: Record<string, unknown>[] = []

    for (const m of kpiPeran) {
      const nilai = hitungNilai(m.kode, jumlahIdeNik)
      const bobot = Number(m.bobot)
      const target = Number(m.target_default)
      const score = hitungScore(m.formula_jenis, nilai, target, bobot)
      skorBaris.push(score)
      barisKaryawan.push({
        urutan: 0,
        nik: k.id_karyawan,
        nama_lengkap: k.nama,
        unit_usaha: k.unit_usaha,
        divisi: k.divisi,
        departemen: k.departemen,
        peran,
        definisi_peran: m.definisi_peran,
        kode_kpi: m.kode,
        indikator_penilaian: m.indikator_penilaian,
        definisi: m.definisi,
        metode_pengukuran: m.metode_pengukuran,
        nilai,
        bobot,
        target,
        uom: m.satuan,
        score,
        formula_score: m.formula,
        total_nilai: 0,
        data_pendukung: dp,
      })
    }

    const totalNilai = Math.round(skorBaris.reduce((a, b) => a + b, 0) * 10000) / 10000
    for (const b of barisKaryawan) {
      urutan += 1
      b.urutan = urutan
      b.total_nilai = totalNilai
      potongan.push(b)
    }
  }

  if (potongan.length === 0) {
    kirimGalat(
      res,
      'E-VAL-001',
      { tahun },
      'Tidak ada karyawan aktif dengan KPI yang cocok (PERAN CI belum ditetapkan?)',
    )
    return
  }

  const checksum = checksumRekap(potongan)
  const { data: proses, error: errProses } = await supabase
    .from('rekap_proses')
    .insert({
      tahun_siklus: tahun,
      status: 'DRAF',
      jumlah_karyawan: jumlahKaryawan,
      jumlah_baris: potongan.length,
      checksum,
      dihitung_oleh: pengguna.id_karyawan,
      catatan:
        'NILAI "-" (SCORE 0) untuk KODE yang data pengukurannya belum tersedia (BR-703); PERAN CI mengikuti master_karyawan.peran_ci (default NON1).',
    })
    .select('id')
    .maybeSingle()

  if (errProses || !proses) {
    kirimGalat(res, 'E-SRV-001', { pesan: errProses?.message ?? 'gagal membuat proses rekap' })
    return
  }
  const rekapId = (proses as { id: string }).id

  for (let i = 0; i < potongan.length; i += 500) {
    const potong = potongan.slice(i, i + 500).map((b) => ({ ...b, rekap_id: rekapId }))
    const { error } = await supabase.from('rekap_baris').insert(potong)
    if (error) {
      await supabase.from('rekap_proses').delete().eq('id', rekapId)
      kirimGalat(res, 'E-SRV-001', { pesan: error.message })
      return
    }
  }

  try {
    await catatAudit({
      pelaku: { id_karyawan: pengguna.id_karyawan, nama: pengguna.nama, peran: pengguna.peran },
      modul: 'REKAP',
      entitas: 'TAHUN SIKLUS',
      entitas_id: String(tahun),
      aksi: 'HITUNG',
      nilai_sesudah: {
        rekap_id: rekapId,
        tahun_siklus: tahun,
        jumlah_karyawan: jumlahKaryawan,
        jumlah_baris: potongan.length,
        checksum,
      },
      req,
    })
  } catch {
    kirimGalat(res, 'E-AUDIT-001', { rekap_id: rekapId, catatan: 'Rekap DRAF tersimpan; audit gagal.' })
    return
  }

  kirimJson(res, 201, {
    ok: true,
    rekap_id: rekapId,
    tahun_siklus: tahun,
    status: 'DRAF',
    jumlah_karyawan: jumlahKaryawan,
    jumlah_baris: potongan.length,
    checksum,
  })
}
