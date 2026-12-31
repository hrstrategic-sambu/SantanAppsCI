import type { BarisAntreanNilai, RincianNilai } from '@/app/api/penilaian'

/**
 * DATA DUMMY Penilaian Ideation — dipakai hanya bila `/api` offline (preview statis).
 * Data produksi berasal dari Form Ideation melalui `ide?action=antrean-nilai` dan `ide?action=rincian`.
 */
export const KRITERIA_GUGUR_DEMO = [
  { kode: 'K3_SAFETY', nama: 'K3 (Safety)', urutan: 2 },
  { kode: 'KOMPLAIN_FASILITAS', nama: 'Komplain Fasilitas', urutan: 3 },
  { kode: 'KEBIJAKAN_REGULASI', nama: 'Kebijakan & Regulasi Perusahaan', urutan: 4 },
  { kode: 'SEKADAR_RESTORASI', nama: "Sekadar 'Restorasi' (Fungsi Semula)", urutan: 5 },
]

export const KRITERIA_SKOR_DEMO = [
  { kode: 'PROBLEM_DEFINITION', nama: 'Problem Definition', bobot: 0.3, urutan: 1 },
  { kode: 'IMPACT_SCOPE', nama: 'Impact & Scope', bobot: 0.3, urutan: 2 },
  { kode: 'ROI_SEDERHANA', nama: 'ROI sederhana', bobot: 0.4, urutan: 3 },
]

const dasar = {
  tahun_siklus: 2026,
  kategori_project: null,
  status: null,
  gagal: false,
  ide_penilaian: null,
  sudah_dinilai: false,
}

export const ANTREAN_PENILAIAN_DEMO: BarisAntreanNilai[] = [
  {
    ...dasar,
    idea_code: 'ID-2026-HED-04',
    judul: 'Monitoring jam kerja armada menggunakan GPS tracker',
    nik: '05194',
    nama_pengusul: 'BRIAN FERNANDEZ',
    jabatan: 'Supervisor Utility',
    role: 'Supervisor',
    peran_ci: 'NON1',
    unit_usaha_karyawan: 'PT RSUP (Industry)',
    divisi_karyawan: 'Utility Support',
    departemen_karyawan: 'HED',
    unit_usaha: 'PT RSUP (Industry)',
    divisi: 'Utility Support',
    departemen: 'HED',
    dikirim_pada: '2026-12-30T08:20:00+07:00',
    diperbarui_pada: '2026-12-30T08:20:00+07:00',
  },
  {
    ...dasar,
    idea_code: 'ID-2026-PRD-11',
    judul: 'Standarisasi setting mesin pengisian untuk menekan reject',
    nik: '10234',
    nama_pengusul: 'SITI RAHMAWATI',
    jabatan: 'Operator Produksi',
    role: 'Employee',
    peran_ci: 'NON2',
    unit_usaha_karyawan: 'PT Pulau Sambu (Guntung)',
    divisi_karyawan: 'Produksi',
    departemen_karyawan: 'Produksi Santan',
    unit_usaha: 'PT Pulau Sambu (Guntung)',
    divisi: 'Produksi',
    departemen: 'Produksi Santan',
    kategori_project: 'QCC',
    status: 'ANTRIAN',
    dikirim_pada: '2026-11-18T10:15:00+07:00',
    diperbarui_pada: '2026-11-20T14:00:00+07:00',
    ide_penilaian: {
      nilai: 94,
      status_rekomendasi: 'DIREKOMENDASIKAN',
      hasil_tahap_1: 'LOLOS',
      tanggal_dinilai: '2026-11-20T14:00:00+07:00',
      reviewer_nama: 'KOMITE CI',
    },
    sudah_dinilai: true,
  },
  {
    ...dasar,
    idea_code: 'ID-2026-WHS-07',
    judul: 'Penataan ulang rak gudang dengan label QR',
    nik: '07781',
    nama_pengusul: 'ANDI PRATAMA',
    jabatan: 'Staff Gudang',
    role: 'Employee',
    peran_ci: 'CIS1',
    unit_usaha_karyawan: 'PT RSTM',
    divisi_karyawan: 'Supply Chain',
    departemen_karyawan: 'Warehouse',
    unit_usaha: 'PT RSTM',
    divisi: 'Supply Chain',
    departemen: 'Warehouse',
    kategori_project: 'SS',
    dikirim_pada: '2026-10-05T09:30:00+07:00',
    diperbarui_pada: '2026-10-08T11:00:00+07:00',
    ide_penilaian: {
      nilai: 72,
      status_rekomendasi: 'PERLU_REVISI_PEMATANGAN',
      hasil_tahap_1: 'LOLOS',
      tanggal_dinilai: '2026-10-08T11:00:00+07:00',
      reviewer_nama: 'PIC WAREHOUSE',
    },
    sudah_dinilai: true,
  },
]

const ISI_DEMO: Record<string, Omit<RincianNilai['ide'], keyof BarisAntreanNilai> & { target: RincianNilai['target'] }> = {
  'ID-2026-HED-04': {
    scope_area: 'Dept. HED dan relasi',
    deskripsi_kondisi: 'Saat ini pencatatan jam kerja dan alokasi armada masih manual dan kurang akurat.',
    dampak_masalah: 'Data yang dihasilkan tidak akurat dan masih ada potensi human error.',
    penyebab_akar_masalah: 'Data di lapangan tidak akurat.',
    usulan_perbaikan: 'Penambahan alat GPS tracker untuk memantau aktivitas kerja armada.',
    perkiraan_biaya: 3800000,
    target: [
      { aspek: 'QUALITY', target: 'Kualitas data yang dihasilkan diharapkan lebih akurat.' },
      { aspek: 'MORALE', target: 'Pekerjaan lebih mudah dalam pengawasan di lapangan dan lebih kredibel.' },
      { aspek: 'IMAGE', target: 'Mendukung standar audit dan citra departemen.' },
    ],
  },
  'ID-2026-PRD-11': {
    scope_area: 'Line pengisian santan kemasan',
    deskripsi_kondisi: 'Setting mesin berbeda antar shift sehingga volume isi tidak stabil.',
    dampak_masalah: 'Reject kemasan meningkat dan waktu penyesuaian mesin bertambah.',
    penyebab_akar_masalah: 'Belum ada standar parameter setting dan checklist pergantian shift.',
    usulan_perbaikan: 'Membuat standar parameter, visual checklist, dan pelatihan operator.',
    perkiraan_biaya: 1500000,
    target: [
      { aspek: 'QUALITY', target: 'Reject turun minimal 30%.' },
      { aspek: 'PRODUCTIVITY', target: 'Waktu setting berkurang 15 menit per shift.' },
    ],
  },
  'ID-2026-WHS-07': {
    scope_area: 'Gudang bahan pendukung',
    deskripsi_kondisi: 'Lokasi barang sulit ditemukan karena label rak tidak seragam.',
    dampak_masalah: 'Waktu picking lama dan stok sering salah ambil.',
    penyebab_akar_masalah: 'Penamaan lokasi belum terstandar.',
    usulan_perbaikan: 'Menata ulang rak dan memasang label lokasi berbasis QR.',
    perkiraan_biaya: 2500000,
    target: [
      { aspek: 'DELIVERY', target: 'Waktu picking lebih cepat.' },
      { aspek: 'COST', target: 'Mengurangi kerugian akibat salah ambil barang.' },
    ],
  },
}

const SKOR_DEMO: Record<string, [number, number, number]> = {
  'ID-2026-PRD-11': [5, 4, 5],
  'ID-2026-WHS-07': [4, 4, 3],
}

/** Riwayat penilaian dummy di memori (hilang saat reload) agar "Nilai Kembali" menampilkan data terakhir. */
const riwayatDemo = new Map<string, { penilaian: RincianNilai['penilaian']; gate: RincianNilai['gate']; kategori: string | null }>()

export function simpanPenilaianDemo(
  ideaCode: string,
  penilaian: NonNullable<RincianNilai['penilaian']>,
  gate: RincianNilai['gate'],
  kategori: string | null,
) {
  riwayatDemo.set(ideaCode, { penilaian, gate, kategori })
}

export function rincianPenilaianDemo(ideaCode: string): RincianNilai | null {
  const baris = ANTREAN_PENILAIAN_DEMO.find((b) => b.idea_code === ideaCode)
  const isi = ISI_DEMO[ideaCode]
  if (!baris || !isi) return null
  const { target, ...detail } = isi
  const tersimpan = riwayatDemo.get(ideaCode)
  const skor = SKOR_DEMO[ideaCode]
  const p = baris.ide_penilaian
  const awal: RincianNilai['penilaian'] =
    p && skor
      ? {
          hasil_tahap_1: p.hasil_tahap_1,
          skor_problem_definition: skor[0],
          skor_impact_scope: skor[1],
          skor_roi: skor[2],
          nilai: p.nilai,
          status_rekomendasi: p.status_rekomendasi,
          catatan_problem_definition: 'Data baseline sudah tersedia.',
          catatan_impact_scope: null,
          catatan_roi: null,
          reviewer_nama: p.reviewer_nama,
          tanggal_dinilai: p.tanggal_dinilai,
        }
      : null
  return {
    ide: { ...baris, ...detail, kategori_project: tersimpan ? tersimpan.kategori : baris.kategori_project },
    target,
    kriteria_gugur: KRITERIA_GUGUR_DEMO,
    kriteria_skor: KRITERIA_SKOR_DEMO,
    penilaian: tersimpan?.penilaian ?? awal,
    gate: tersimpan?.gate ?? (awal ? KRITERIA_GUGUR_DEMO.map((k) => ({ kriteria_kode: k.kode, jawaban: false, catatan: null })) : []),
    dokumentasi: [],
  }
}
