/** Konstanta & perhitungan lokal layar Penilaian Ideation (cermin BR-305/BR-306; server tetap penentu akhir). */

export const ASPEK_SKOR: Record<string, { kodeApi: 'problem_definition' | 'impact_scope' | 'roi'; catatan: string }> = {
  PROBLEM_DEFINITION: { kodeApi: 'problem_definition', catatan: 'catatan_problem_definition' },
  IMPACT_SCOPE: { kodeApi: 'impact_scope', catatan: 'catatan_impact_scope' },
  ROI_SEDERHANA: { kodeApi: 'roi', catatan: 'catatan_roi' },
}

export const KATEGORI_SAH = ['SS', 'QCC', 'QCP'] as const

export const AMBANG_REKOMENDASI = 80
export const AMBANG_REVISI = 65

/** NILAI = round((0,30·s1 + 0,30·s2 + 0,40·s3) / 5 × 100, 1) — BR-305 (server memverifikasi ulang). */
export function hitungNilaiLokal(s1: number, s2: number, s3: number): number {
  return Math.round(((0.3 * s1 + 0.3 * s2 + 0.4 * s3) / 5) * 100 * 10) / 10
}

export function rekomendasiLokal(nilai: number): string {
  if (nilai >= AMBANG_REKOMENDASI) return 'DIREKOMENDASIKAN'
  if (nilai >= AMBANG_REVISI) return 'PERLU_REVISI_PEMATANGAN'
  return 'TIDAK_DIREKOMENDASIKAN'
}

export const LABEL_REKOMENDASI: Record<string, string> = {
  DIREKOMENDASIKAN: 'Direkomendasikan',
  PERLU_REVISI_PEMATANGAN: 'Perlu Revisi / Pematangan Ide',
  TIDAK_DIREKOMENDASIKAN: 'Tidak Direkomendasikan',
}

export const KELAS_STATUS: Record<string, string> = {
  BELUM: 'border-[#F2D5B3] bg-[#FEF4E7] text-[#92400E]',
  SUDAH: 'border-[#BAE0F5] bg-[#EAF5FC] text-[#0C4A6E]',
  DIREKOMENDASIKAN: 'border-[#BFE4CB] bg-[#ECF8F0] text-[#166534]',
  PERLU_REVISI_PEMATANGAN: 'border-[#ECD3C0] bg-[#FDF5EE] text-[#8C4D1E]',
  TIDAK_DIREKOMENDASIKAN: 'border-[#F0CACA] bg-[#FBEDED] text-[#9B3434]',
}

/** Format tanggal submit DD/MM/YYYY (zona Asia/Jakarta). */
export function tanggalDDMMYYYY(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)
}

export function bagianTanggal(iso: string): { tahun: string; bulan: string } {
  const [, bulan = '', tahun = ''] = tanggalDDMMYYYY(iso).split('/')
  return { tahun, bulan }
}

export const PERTANYAAN_GUGUR: Record<string, string> = {
  K3_SAFETY: 'Apakah ide ini berpotensi membahayakan nyawa, melanggar regulasi APD, atau merusak sistem keselamatan kerja?',
  KOMPLAIN_FASILITAS:
    'Apakah ide ini hanya berisi keluhan sarana prasarana rutin (misal minta ganti lampu mati, minta AC baru, minta perbaikan jalan)?',
  KEBIJAKAN_REGULASI:
    'Apakah ide ini bertentangan dengan kebijakan manajemen, Perjanjian Kerja Bersama (PKB), aturan ketenagakerjaan yang berlaku, atau aturan kawasan berikat?',
  SEKADAR_RESTORASI: 'Apakah usulan ini hanya mengembalikan alat/mesin/proses ke fungsi/kondisi standar aslinya?',
}

export const INFO_SKOR: Record<string, { judul: string; pertanyaan: string; panduan: string[] }> = {
  PROBLEM_DEFINITION: {
    judul: 'Kejelasan Masalah & Kondisi Saat Ini (Problem Definition)',
    pertanyaan: 'Apakah masalah memiliki indikasi/bukti kondisi nyata (current status), data baseline, atau hanya asumsi tanpa dasar?',
    panduan: [
      'Penjelasan masalah hanya berupa keluhan pribadi, dugaan subjektif, atau asumsi sepihak, tidak ada data pendukung.',
      'Masalah nyata diakui ada di lapangan, tetapi hanya diceritakan secara naratif/lisan tanpa pencatatan dan data yang rapi.',
      'Kondisi eksisting dan alur masalah digambarkan cukup jelas secara kualitatif (tahu titik masalahnya di mana).',
      'Masalah terdefinisi secara spesifik dan objektif, ada data baseline terukur rapi ATAU verifikasi gemba detail, disertai bukti lapangan lengkap. (referensi)',
      'Masalah didefinisikan dengan kaidah 5W+1H yang sangat presisi, menunjukkan gap kinerja yang nyata dan kritis, ada data baseline terukur rapi DAN verifikasi gemba detail, disertai bukti lapangan lengkap. (referensi)',
    ],
  },
  IMPACT_SCOPE: {
    judul: 'Dampak / Skala Pengaruh (Impact & Scope)',
    pertanyaan: 'Mana saja area/unit yang terdampak atau merasakan masalah yang sama?',
    panduan: [
      'Dampak sangat kecil dan hanya pada satu aktivitas.',
      'Dampak terbatas pada satu bagian.',
      'Dampak pada satu departemen.',
      'Dampak lintas bagian atau departemen.',
      'Dampak luas lintas departemen/unit dan dapat direplikasi.',
    ],
  },
  ROI_SEDERHANA: {
    judul: 'Rasionalitas Biaya vs Dampak (ROI Sederhana)',
    pertanyaan: 'Apakah biaya/effort yang dibutuhkan sebanding dengan potensi dampak/efisiensi yang dihasilkan?',
    panduan: [
      'Biaya/effort jauh lebih besar dari manfaat.',
      'Manfaat ada, tetapi belum sebanding dengan biaya/effort.',
      'Biaya/effort dan manfaat relatif seimbang.',
      'Manfaat lebih besar dari biaya/effort.',
      'Manfaat sangat besar dengan biaya/effort rendah.',
    ],
  },
}
