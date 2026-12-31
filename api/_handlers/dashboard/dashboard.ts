import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db } from '../../_lib/supabase'
import { kirimGalat, kirimJson, kueri, tolakMetode } from '../../_lib/http'
import { wajibIzin } from '../../_lib/auth'
import { tahunSiklusSekarang } from '../../_lib/poin'

const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

interface IdeBaris {
  id: string
  unit_usaha: string
  nik: string
  status: string | null
  tahun_siklus: number
  dibuat_pada: string
  antrean_sejak: string | null
  gagal: boolean
}

interface PenilaianBaris {
  ide_id: string
  status_rekomendasi: string | null
  nilai: number | string | null
  tanggal_dinilai: string | null
}

interface LaporanBaris {
  ide_id: string
  status: string
  net_terverifikasi: number | string | null
}

interface MasterBaris {
  id_karyawan: string
  unit_usaha: string
  aktif: boolean
}

interface PoinBaris {
  nik: string
  poin: number
  tahun_siklus: number
}

function bulat(n: number, d = 1): number {
  const p = 10 ** d
  return Math.round(n * p) / p
}

function indeksBulan(iso: string | null | undefined): number | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.getUTCMonth()
}

function hariSejak(iso: string | null): number | null {
  if (!iso) return null
  const t = new Date(iso).getTime()
  if (Number.isNaN(t)) return null
  return Math.max(0, Math.floor((Date.now() - t) / 86_400_000))
}

/**
 * GET /api/dashboard?tahun= — FR-108 / FR-801: agregasi nyata untuk Dashboard (menggantikan
 * data dummy): ringkasan 6 kartu, ide masuk/dinilai/rekomendasi per bulan (12 bulan),
 * distribusi status proyek, funnel aging antrean (BR-317: ≤ 91 / 92–183 / > 183 hari),
 * saving TERVERIFIKASI per unit (BR-507), peringkat unit (ide, poin, % partisipasi).
 * Tanpa data pribadi selain agregat. Izin `dashboard.baca` (semua peran).
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    tolakMetode(res, ['GET'])
    return
  }
  const pengguna = await wajibIzin(req, res, 'dashboard.baca')
  if (!pengguna) return
  const tahun = Number(kueri(req, 'tahun') ?? tahunSiklusSekarang()) || tahunSiklusSekarang()

  const supabase = db()
  const [ideQ, penQ, lapQ, paQ, masterQ, poinQ] = await Promise.all([
    supabase
      .from('ide')
      .select('id, unit_usaha, nik, status, tahun_siklus, dibuat_pada, antrean_sejak, gagal')
      .eq('tahun_siklus', tahun)
      .limit(5000),
    supabase.from('ide_penilaian').select('ide_id, status_rekomendasi, nilai, tanggal_dinilai').limit(5000),
    supabase.from('laporan_hasil').select('ide_id, status, net_terverifikasi').eq('status', 'TERVERIFIKASI').limit(5000),
    supabase.from('penilaian_akhir').select('ide_id').limit(5000),
    supabase.from('master_karyawan').select('id_karyawan, unit_usaha, aktif').eq('aktif', true).limit(20000),
    supabase.from('buku_poin').select('nik, poin, tahun_siklus').eq('tahun_siklus', tahun).limit(20000),
  ])
  const err = ideQ.error ?? penQ.error ?? lapQ.error ?? paQ.error ?? masterQ.error ?? poinQ.error
  if (err) {
    kirimGalat(res, 'E-SRV-001', { pesan: err.message })
    return
  }

  const ide = (ideQ.data ?? []) as IdeBaris[]
  const penilaian = (penQ.data ?? []) as PenilaianBaris[]
  const laporan = (lapQ.data ?? []) as LaporanBaris[]
  const pa = (paQ.data ?? []) as Array<{ ide_id: string }>
  const master = (masterQ.data ?? []) as MasterBaris[]
  const poin = (poinQ.data ?? []) as PoinBaris[]

  const ideIds = new Set(ide.map((i) => i.id))
  const penilaianTahun = penilaian.filter((p) => ideIds.has(p.ide_id))
  const paSet = new Set(pa.filter((p) => ideIds.has(p.ide_id)).map((p) => p.ide_id))
  const unitById = new Map(ide.map((i) => [i.id, i.unit_usaha]))
  const masterUnit = new Map(master.map((m) => [m.id_karyawan, m.unit_usaha]))
  const unitKaryawan = new Map<string, number>()
  for (const m of master) unitKaryawan.set(m.unit_usaha, (unitKaryawan.get(m.unit_usaha) ?? 0) + 1)

  const totalIde = ide.length
  const direkomendasikan = penilaianTahun.filter((p) => p.status_rekomendasi === 'DIREKOMENDASIKAN').length
  const proyekDijalankan = ide.filter((i) => i.status === 'DIJALANKAN').length
  const proyekSelesai = ide.filter((i) => i.status === 'SELESAI').length
  const savingTerverifikasi = bulat(
    laporan.filter((l) => ideIds.has(l.ide_id)).reduce((a, l) => a + (Number(l.net_terverifikasi) || 0), 0),
    2,
  )
  const pengaju = new Set(ide.map((i) => i.nik).filter(Boolean))
  const partisipasi = master.length > 0 ? bulat((pengaju.size / master.length) * 100, 1) : 0

  const perBulan = BULAN_PENDEK.map((bulan) => ({ bulan, masuk: 0, dinilai: 0, rekomendasi: 0 }))
  for (const i of ide) {
    const m = indeksBulan(i.dibuat_pada)
    if (m !== null) perBulan[m].masuk += 1
  }
  for (const p of penilaianTahun) {
    const m = indeksBulan(p.tanggal_dinilai)
    if (m === null) continue
    perBulan[m].dinilai += 1
    if (p.status_rekomendasi === 'DIREKOMENDASIKAN') perBulan[m].rekomendasi += 1
  }

  const statusProyek = { dijalankan: 0, persiapan: 0, ditunda: 0, menunggu_penilaian_akhir: 0, selesai: 0, ditutup: 0 }
  for (const i of ide) {
    if (i.status === 'DIJALANKAN') statusProyek.dijalankan += 1
    else if (i.status === 'PERSIAPAN_PERSETUJUAN') statusProyek.persiapan += 1
    else if (i.status === 'DITUNDA') statusProyek.ditunda += 1
    else if (i.status === 'SELESAI') {
      if (paSet.has(i.id)) statusProyek.selesai += 1
      else statusProyek.menunggu_penilaian_akhir += 1
    } else if (i.status === 'DITUTUP') statusProyek.ditutup += 1
  }

  const aging = { b0_3: 0, b3_6: 0, b6_plus: 0 }
  for (const i of ide) {
    if (i.status !== 'ANTRIAN') continue
    const hari = hariSejak(i.antrean_sejak)
    if (hari === null) continue
    if (hari <= 91) aging.b0_3 += 1
    else if (hari <= 183) aging.b3_6 += 1
    else aging.b6_plus += 1
  }

  const savingPerUnit: Record<string, number> = {}
  for (const l of laporan) {
    const unit = unitById.get(l.ide_id)
    if (!unit) continue
    savingPerUnit[unit] = bulat((savingPerUnit[unit] ?? 0) + (Number(l.net_terverifikasi) || 0), 2)
  }

  const perUnit = new Map<string, { ide: number; pengaju: Set<string>; poin: number }>()
  const entriUnit = (unit: string) => {
    const ada = perUnit.get(unit)
    if (ada) return ada
    const kosong = { ide: 0, pengaju: new Set<string>(), poin: 0 }
    perUnit.set(unit, kosong)
    return kosong
  }
  for (const i of ide) {
    const u = entriUnit(i.unit_usaha)
    u.ide += 1
    if (i.nik) u.pengaju.add(i.nik)
  }
  for (const p of poin) {
    const unit = masterUnit.get(p.nik)
    if (!unit) continue
    entriUnit(unit).poin += Number(p.poin) || 0
  }
  const peringkatUnit = [...perUnit.entries()]
    .map(([unit, u]) => {
      const total = unitKaryawan.get(unit) ?? 0
      return { unit, ide: u.ide, poin: u.poin, partisipasi: total > 0 ? bulat((u.pengaju.size / total) * 100, 1) : 0 }
    })
    .sort((a, b) => b.partisipasi - a.partisipasi || b.poin - a.poin || b.ide - a.ide)

  const catatan: string[] = []
  if (totalIde === 0) catatan.push(`Belum ada ide untuk tahun siklus ${tahun}.`)
  if (laporan.length === 0) catatan.push('Belum ada saving TERVERIFIKASI (BR-507).')
  catatan.push('Target saving per unit belum ada di master — grafik saving menampilkan aktual terverifikasi saja.')

  kirimJson(res, 200, {
    tahun,
    ringkasan: {
      total_ide: totalIde,
      direkomendasikan,
      proyek_dijalankan: proyekDijalankan,
      proyek_selesai: proyekSelesai,
      saving_terverifikasi: savingTerverifikasi,
      partisipasi,
      karyawan_aktif: master.length,
    },
    ide_per_bulan: perBulan,
    status_proyek: statusProyek,
    aging,
    saving_per_unit: savingPerUnit,
    peringkat_unit: peringkatUnit,
    catatan,
  })
}
