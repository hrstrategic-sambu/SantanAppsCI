import { db } from './supabase'
import { bacaStandar, poinOrangUntuk } from './poinHitung'

export interface UsulanPoin {
  kunci: string
  nik: string
  nama: string
  dept: string | null
  tahap: 'IDE' | 'CHARTER' | 'GAGAL'
  kategori: string | null
  peran: string | null
  poin: number
  sumber: string
  keterangan: string
  ide_id: string | null
}

export interface HasilUsulan {
  tahun: number
  kuota_ide: number
  usulan: UsulanPoin[]
  per_tahap: Record<string, { jumlah: number; poin: number }>
  catatan: string[]
}

interface PenilaianEmbed {
  hasil_tahap_1: string
  nilai: number | null
  status_rekomendasi: string
  tanggal_dinilai: string
}

interface IdeBaris {
  id: string
  idea_code: string
  nik: string
  nama_pengusul: string
  departemen: string
  kategori_project: string | null
  gagal: boolean
  ide_penilaian: PenilaianEmbed | PenilaianEmbed[] | null
  charter_presentasi: Array<{ presentasi_ke: number; keputusan: string | null; diputuskan_pada: string | null }> | null
  ide_tim: Array<{
    nik: string
    nama: string
    departemen: string | null
    peran_tim: string
    ditambahkan_pada: string
  }> | null
}

/**
 * FR-POIN-008 / BR-611: bandingkan hak poin (ide & proyek yang memenuhi syarat) dengan isi
 * Buku Poin → usulan baris MASUK untuk disetujui Komite (tidak menulis apa pun di sini).
 * Tahap: IDE (berpoin / tidak direkomendasikan / gugur), CHARTER (DISETUJUI, beku BR-607),
 * GAGAL (gagal = true). Tahap HASIL memerlukan nilai akhir (FR-AKH-003).
 */
export async function hitungUsulan(tahun: number): Promise<HasilUsulan> {
  const supabase = db()
  const [standarData, kuotaData, bukuData, ideData] = await Promise.all([
    supabase.from('standar_poin').select('kunci, nilai'),
    supabase.from('pengaturan_sistem').select('nilai').eq('kunci', 'poin.kuota_ide_per_orang_per_tahun').maybeSingle(),
    supabase.from('buku_poin').select('nik, tahap, sumber, ide_id').eq('tahun_siklus', tahun),
    supabase
      .from('ide')
      .select(
        'id, idea_code, nik, nama_pengusul, departemen, kategori_project, gagal, ide_penilaian(hasil_tahap_1, nilai, status_rekomendasi, tanggal_dinilai), charter_presentasi(presentasi_ke, keputusan, diputuskan_pada), ide_tim(nik, nama, departemen, peran_tim, ditambahkan_pada)',
      )
      .eq('tahun_siklus', tahun),
  ])

  const standar = bacaStandar((standarData.data ?? []) as Array<{ kunci: string; nilai: unknown }>)
  const kuotaIde = Number((kuotaData.data as { nilai: unknown } | null)?.nilai ?? 5)
  const sudah = new Set<string>()
  for (const b of (bukuData.data ?? []) as Array<{ nik: string; tahap: string; sumber: string | null; ide_id: string | null }>) {
    sudah.add(`${b.nik}|${b.tahap}|${b.sumber ?? ''}|${b.ide_id ?? ''}`)
  }

  const usulan: UsulanPoin[] = []
  const catatan: string[] = []
  const terpakaiKuota: Record<string, number> = {}

  const tambah = (u: UsulanPoin): void => {
    const kunciBuku = `${u.nik}|${u.tahap}|${u.sumber}|${u.ide_id ?? ''}`
    if (sudah.has(kunciBuku)) return
    sudah.add(kunciBuku)
    usulan.push(u)
  }

  const ideList = (ideData.data ?? []) as IdeBaris[]
  const berpoin: Array<{ ide: IdeBaris; pen: PenilaianEmbed; kategori: string }> = []

  for (const ide of ideList) {
    const pen = Array.isArray(ide.ide_penilaian) ? ide.ide_penilaian[0] : ide.ide_penilaian
    if (!pen) continue
    const kategori = ide.kategori_project ?? 'SS'

    if (pen.hasil_tahap_1 === 'LOLOS' && pen.nilai !== null && pen.nilai >= 65) {
      berpoin.push({ ide, pen, kategori })
      continue
    }
    // Tidak masuk antrean (nilai < 65 / gugur) → poin TOLAK (BR-605)
    const poinTolak = poinOrangUntuk(standar, kategori, 'TOLAK')
    if (poinTolak > 0) {
      tambah({
        kunci: `IDE-TOLAK|${ide.idea_code}|${ide.nik}`,
        nik: ide.nik,
        nama: ide.nama_pengusul,
        dept: ide.departemen,
        tahap: 'IDE',
        kategori: ide.kategori_project,
        peran: null,
        poin: poinTolak,
        sumber: pen.hasil_tahap_1 === 'GUGUR' ? 'IDE_GUGUR' : 'IDE_TIDAK_DIREKOMENDASIKAN',
        keterangan: `Ide ${ide.idea_code} ${pen.hasil_tahap_1 === 'GUGUR' ? 'gugur' : `NILAI ${pen.nilai}`} (BR-605)`,
        ide_id: ide.id,
      })
    }
  }

  // IDE berpoin dengan kuota per orang per tahun (BR-606)
  berpoin.sort((a, b) => (a.pen.tanggal_dinilai < b.pen.tanggal_dinilai ? -1 : 1))
  for (const { ide, pen, kategori } of berpoin) {
    const poinIde = poinOrangUntuk(standar, kategori, 'IDE')
    if (poinIde <= 0) continue
    const sudahDipakai = terpakaiKuota[ide.nik] ?? 0
    if (kuotaIde > 0 && sudahDipakai >= kuotaIde) {
      catatan.push(`Kuota ide berpoin ${ide.nik} tercapai (${kuotaIde}); ${ide.idea_code} tanpa poin ide (BR-606)`)
      continue
    }
    terpakaiKuota[ide.nik] = sudahDipakai + 1
    tambah({
      kunci: `IDE|${ide.idea_code}|${ide.nik}`,
      nik: ide.nik,
      nama: ide.nama_pengusul,
      dept: ide.departemen,
      tahap: 'IDE',
      kategori: ide.kategori_project,
      peran: null,
      poin: poinIde,
      sumber: 'IDE_DINILAI',
      keterangan: `Ide ${ide.idea_code} NILAI ${pen.nilai} (${pen.status_rekomendasi})`,
      ide_id: ide.id,
    })
  }

  for (const ide of ideList) {
    const kategori = ide.kategori_project ?? 'SS'
    const tim = ide.ide_tim ?? []

    // CHARTER — keputusan terakhir DISETUJUI; anggota yang masuk setelah itu tidak ikut (BR-607)
    const presentasi = [...(ide.charter_presentasi ?? [])].sort((a, b) => b.presentasi_ke - a.presentasi_ke)
    const terakhir = presentasi[0]
    if (terakhir?.keputusan === 'DISETUJUI') {
      const poinCharter = poinOrangUntuk(standar, kategori, 'SETUJU')
      if (poinCharter > 0) {
        for (const t of tim) {
          if ((standar.bobotPeran[t.peran_tim] ?? 0) <= 0) continue
          if (terakhir.diputuskan_pada && t.ditambahkan_pada > terakhir.diputuskan_pada) continue
          tambah({
            kunci: `CHARTER|${ide.idea_code}|${t.nik}`,
            nik: t.nik,
            nama: t.nama,
            dept: t.departemen,
            tahap: 'CHARTER',
            kategori: ide.kategori_project,
            peran: t.peran_tim,
            poin: poinCharter,
            sumber: 'CHARTER_DISETUJUI',
            keterangan: `Charter ${ide.idea_code} disetujui panelis (BR-605)`,
            ide_id: ide.id,
          })
        }
      }
    }

    // GAGAL — ide ditutup setelah pernah DIJALANKAN (gagal = true, BR-319)
    if (ide.gagal) {
      const poinGagal = poinOrangUntuk(standar, kategori, 'GAGAL')
      if (poinGagal > 0) {
        for (const t of tim) {
          if ((standar.bobotPeran[t.peran_tim] ?? 0) <= 0) continue
          tambah({
            kunci: `GAGAL|${ide.idea_code}|${t.nik}`,
            nik: t.nik,
            nama: t.nama,
            dept: t.departemen,
            tahap: 'GAGAL',
            kategori: ide.kategori_project,
            peran: t.peran_tim,
            poin: poinGagal,
            sumber: 'PROYEK_GAGAL',
            keterangan: `Proyek ${ide.idea_code} ditutup/gagal (BR-605)`,
            ide_id: ide.id,
          })
        }
      }
    }
  }

  catatan.push(
    'Tahap HASIL (poin tim per band, BR-604) belum dihitung — memerlukan nilai akhir (FR-AKH-003).',
  )

  const perTahap: Record<string, { jumlah: number; poin: number }> = {}
  for (const u of usulan) {
    perTahap[u.tahap] = perTahap[u.tahap] ?? { jumlah: 0, poin: 0 }
    perTahap[u.tahap].jumlah += 1
    perTahap[u.tahap].poin += u.poin
  }

  return { tahun, kuota_ide: kuotaIde, usulan, per_tahap: perTahap, catatan }
}
