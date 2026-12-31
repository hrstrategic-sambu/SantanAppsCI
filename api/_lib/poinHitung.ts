/** Perhitungan murni poin (BR-603, BR-604, BR-605, BR-408) — tanpa akses database. */

export type BandSkor = 'DASAR' | 'TENGAH' | 'TERTINGGI'

export interface BarisTim {
  nik: string
  peran: string
}

/** Band skor dari NILAI: < 70 dasar · 70–84,9 tengah · > 84,9 tertinggi (BR-408). */
export function bandSkorDari(nilai: number, ambangTengah: number, ambangTinggi: number): BandSkor {
  if (nilai > ambangTinggi) return 'TERTINGGI'
  if (nilai >= ambangTengah) return 'TENGAH'
  return 'DASAR'
}

export interface AlokasiPoin {
  nik: string
  peran: string
  poin: number
}

export interface HasilBagiPoin {
  alokasi: AlokasiPoin[]
  total_bobot: number
  sisa_ke_ketua: number
}

/**
 * FR-POIN-003 / BR-604: poin_orang = floor(poin_tim × bobot_peran ÷ total_bobot);
 * sisa pembulatan diberikan ke KETUA (bila tidak ada, bobot terbesar). Bobot 0 (CI ADVOCATE)
 * tidak menerima poin.
 */
export function bagiPoinTim(poinTim: number, tim: BarisTim[], bobotPeran: Record<string, number>): HasilBagiPoin {
  const layak = tim.filter((t) => (bobotPeran[t.peran] ?? 0) > 0)
  const totalBobot = layak.reduce((acc, t) => acc + (bobotPeran[t.peran] ?? 0), 0)
  if (totalBobot <= 0 || poinTim <= 0 || layak.length === 0) {
    return { alokasi: [], total_bobot: totalBobot, sisa_ke_ketua: 0 }
  }

  const alokasi: AlokasiPoin[] = layak.map((t) => ({
    nik: t.nik,
    peran: t.peran,
    poin: Math.floor((poinTim * (bobotPeran[t.peran] ?? 0)) / totalBobot),
  }))
  const terbagi = alokasi.reduce((acc, a) => acc + a.poin, 0)
  const sisa = poinTim - terbagi

  if (sisa > 0) {
    const iKetua = alokasi.findIndex((a) => a.peran === 'KETUA')
    const target =
      iKetua >= 0
        ? iKetua
        : alokasi.reduce(
            (best, a, i) =>
              (bobotPeran[a.peran] ?? 0) > (bobotPeran[alokasi[best].peran] ?? 0) ? i : best,
            0,
          )
    alokasi[target].poin += sisa
  }

  return { alokasi, total_bobot: totalBobot, sisa_ke_ketua: sisa }
}

export interface StandarPoin {
  poinTim: Record<string, number[]>
  poinOrang: Record<string, Record<string, number>>
  bobotPeran: Record<string, number>
  ambangTengah: number
  ambangTinggi: number
}

function keAngkaArray(v: unknown): number[] {
  return Array.isArray(v) ? v.map((x) => Number(x)) : []
}

function keAngkaMap(v: unknown): Record<string, number> {
  const keluar: Record<string, number> = {}
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) keluar[k] = Number(x)
  }
  return keluar
}

/** Uraikan baris `standar_poin` menjadi struktur siap pakai (default BRD bila kunci hilang). */
export function bacaStandar(baris: Array<{ kunci: string; nilai: unknown }>): StandarPoin {
  const standar: StandarPoin = {
    poinTim: { SS: [10, 20, 30], QCC: [100, 150, 200], QCP: [150, 200, 250] },
    poinOrang: {
      SS: { IDE: 1, TOLAK: 0, SETUJU: 0, GAGAL: 1 },
      QCC: { IDE: 1, TOLAK: 1, SETUJU: 2, GAGAL: 2 },
      QCP: { IDE: 1, TOLAK: 1, SETUJU: 2, GAGAL: 2 },
    },
    bobotPeran: { KETUA: 3, ANGGOTA: 2, AHLI_PENDUKUNG: 1, CI_SPONSOR: 1, CI_ADVOCATE: 0 },
    ambangTengah: 70,
    ambangTinggi: 84.9,
  }
  for (const r of baris) {
    if (r.kunci.startsWith('poin_tim.')) {
      const kat = r.kunci.split('.')[1] ?? ''
      const arr = keAngkaArray(r.nilai)
      if (kat && arr.length === 3) standar.poinTim[kat] = arr
    } else if (r.kunci.startsWith('poin_orang.')) {
      const kat = r.kunci.split('.')[1] ?? ''
      const map = keAngkaMap(r.nilai)
      if (kat && Object.keys(map).length > 0) standar.poinOrang[kat] = map
    } else if (r.kunci === 'bobot_peran') {
      const map = keAngkaMap(r.nilai)
      if (Object.keys(map).length > 0) standar.bobotPeran = map
    } else if (r.kunci === 'band_skor.ambang_tengah') {
      standar.ambangTengah = Number(r.nilai)
    } else if (r.kunci === 'band_skor.ambang_tinggi') {
      standar.ambangTinggi = Number(r.nilai)
    }
  }
  return standar
}

/** Poin tim untuk (kategori, band) — BR-603. */
export function poinTimUntuk(standar: StandarPoin, kategori: string, band: BandSkor): number {
  const arr = standar.poinTim[kategori]
  if (!arr || arr.length !== 3) return 0
  return [arr[0], arr[1], arr[2]][['DASAR', 'TENGAH', 'TERTINGGI'].indexOf(band)] ?? 0
}

/** Poin orang untuk (kategori, kunci tahap) — BR-605. */
export function poinOrangUntuk(standar: StandarPoin, kategori: string, kunci: 'IDE' | 'TOLAK' | 'SETUJU' | 'GAGAL'): number {
  return Number(standar.poinOrang[kategori]?.[kunci] ?? 0)
}
