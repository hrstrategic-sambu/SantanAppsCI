// Pemeriksaan palet SANTAN — memastikan tidak ada kelas/hex ungu-pink di src/.
// Jalankan: node scripts/check-palette.mjs   (exit 1 bila ada temuan)
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'

const ROOT = 'src'
const POLA = [
  /(purple|violet|fuchsia|pink|indigo|rose)-[0-9]/,
  /#(5B3E86|9E3B52|5558B8|6E56A8|F2ECF9|FCECEF)/i,
]
const EKSTENSI = new Set(['.ts', '.tsx', '.css'])

function* berkas(dir) {
  for (const nama of readdirSync(dir)) {
    const p = join(dir, nama)
    if (statSync(p).isDirectory()) yield* berkas(p)
    else if (EKSTENSI.has(extname(nama))) yield p
  }
}

let temuan = 0
let diperiksa = 0
for (const p of berkas(ROOT)) {
  diperiksa += 1
  const baris = readFileSync(p, 'utf8').split(/\r?\n/)
  baris.forEach((teks, i) => {
    for (const pola of POLA) {
      if (pola.test(teks)) {
        temuan += 1
        console.log(`${p}:${i + 1}  ${teks.trim().slice(0, 120)}`)
      }
    }
  })
}

if (temuan === 0) {
  console.log(`OK — ${diperiksa} berkas diperiksa, 0 warna terlarang (ungu/pink) di ${ROOT}/.`)
} else {
  console.error(`DITEMUKAN ${temuan} pemakaian warna terlarang (lihat docs/UI_GUIDELINES_SANTAN.md).`)
  process.exit(1)
}
