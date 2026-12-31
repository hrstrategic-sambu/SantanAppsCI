# Pedoman UI SANTAN (mengikuti OnePerformanceAppraisal / PA)

> Dokumen kerja antarmuka. Acuan visual: repo PA (`OnePerformanceSystem`) — token, komponen, kartu, login.
> Larangan warna: **tanpa ungu & pink** (instruksi pemilik proses, sejalan dengan `EXEC_THEME_PALETTE` PA).

## 1. Token warna

Sumber: `src/styles/theme.css` (disalin dari `OnePerformanceSystem/src/styles/theme.css`) + token tambahan SANTAN.

| Token | Nilai | Pemakaian |
|---|---|---|
| `--primary` | `#1A284F` | aksen utama, tombol, judul, menu aktif (hover `#131d3b`) |
| `--sidebar` | `#F4F6FC` | latar hover baris, chip header, thead tabel |
| `--sidebar-foreground` / `--sidebar-accent` | `#1A284F` / `#e8ecf5` | teks di atas `#F4F6FC` / hover sekunder |
| `--muted` / `--muted-foreground` | `#ececf0` / `#717182` | teks sekunder |
| `--input-background` | `#f3f3f5` | latar input |
| `--destructive` | `#d4183d` | hanya pesan error / aksi hapus |
| `--radius` | `0.625rem` | `sm/md/lg/xl` turunan |
| `--chart-santan-1…8` | `#2F5597`, `#248277`, `#2378A6`, `#C07A28`, `#C76332`, `#5B8731`, `#EA9942`, `#475569` | grafik — 8 warna = 8 aspek **QCDSMPEI** |
| `--santan-ok / warn / bad / neutral` | `#2E8555` / `#EA9942` / `#B84A4A` / `#475569` | status & band capaian |

**Tone kartu statistik** (tanpa ungu/pink): `navy #1E3A6E` · `emerald #2D6A5B` · `terracotta #A85D43` · `slate #142546` · `teal #1B6B7A` · `amber #C07A28`.

**Dilarang** (tidak boleh muncul sebagai kelas/hex): `purple-*`, `violet-*`, `fuchsia-*`, `pink-*`, `indigo-*`, `rose-*`, `#5B3E86` (plum), `#9E3B52` (rose), `#5558B8` (indigo), `#6E56A8` (amethyst).

## 2. Tipografi & bentuk

- Font: **stack sistem Tailwind** (`font-sans`), tanpa webfont — sama seperti PA (`src/styles/fonts.css` PA kosong).
- `html { font-size: 16px }`; `h1 2xl`, `h2 xl`, `h3 lg`, `h4 base`, weight **500**; `label`, `button`, `input` base 16px (dari `@layer base` PA di `theme.css`).
- Radius: `rounded-xl` untuk tombol/input/menu, `rounded-2xl` untuk kartu & panel.
- Animasi: `pa-bar-animate`, `pa-card-motion`, `pa-infographic-surface`, `pa-donut-hover`, `pa-funnel-tier`, `pa-dual-scroll-*` (`src/styles/animations.css`).

## 3. Struktur aplikasi (`src/app/components/AppFrame.tsx`)

- **Tanpa sidebar kiri.** Header 2 baris (sticky):
  1. Logo Sambu Group (`Logo_Sambu_Group_transparent.png`, `h-8`) + label **SANTAN** + **menu utama horizontal** (`HeaderMenu`) + aksi kanan (`TopbarActions`: chip unit usaha, tahun siklus, notifikasi, toggle ID/EN, menu pengguna).
  2. **Pill bar sub-modul** (`ModuleTabBar`, pola `ModuleRouteNav` PA) — tampil hanya bila halaman aktif punya sub-menu.
- Konten: `main p-4 md:p-8`; footer `Copyright ©2026 Sambu Group`.
- Menu mobile (`< lg`): tombol hamburger membuka daftar menu akordeon di bawah header.
- Menu difilter per peran (`src/app/navigation/menuConfig.ts` → `menuTerlihat`); peran dari sesi (Fase Demo) / RBAC server (produksi).

### Struktur menu
`Dashboard` · `Ideation ▾` (Form Ideation, Penilaian Ideation, Cek Status Ide) · `Implementasi ▾` (Kanban, Tim Proyek, Aging Antrean) · `Charter & Penilaian ▾` (Project Charter, Presentasi & Sesi Panelis, Penilaian Akhir, Berita Acara) · `Hasil & Saving ▾` (Laporan Hasil, Verifikasi Saving) · `Poin & Hadiah ▾` (Buku Poin & Saldo, Katalog Hadiah, Penukaran, Koreksi Poin) · `Rekap & Ekspor ▾` (Rekap Capaian CI, Ekspor 16 Kolom POJS, Kirim ke POJS) · `Master ▾` (Karyawan, KPI, Pelatihan) · `Referensi ▾` (Dokumen & Template, Pengaturan & Pengingat, Kriteria Charter & Akhir) · **`Audit Trail`** (top-level, Komite/Administrator).

## 4. Halaman Login (`src/app/pages/LoginPage.tsx` + `pages/login/*`)

Format sama dengan PA:
1. Latar putih + gambar peta dunia (`src/imports/image-3.png`, `w-[70%] opacity-60`, tengah).
2. Logo Sambu Group `h-24` + tagline `SANTAN — CONTINUOUS IMPROVEMENT` (uppercase, `tracking-[0.22em]`, `#1A284F`).
3. **Langkah 1 — Pilih unit usaha**: grid kartu (`max-w-[980px]`, 1/2/3 kolom), logo di dalam `clipPath: polygon(50% 6%, 94% 88%, 6% 88%)`, fallback ikon `Building2`, nama unit uppercase + badge kode unit.
4. **Langkah 2 — Form**: kartu `max-w-[420px] bg-white/80 backdrop-blur-md rounded-2xl border border-white/80 px-8 py-8 shadow-xl`; isi **ID Karyawan** + **4 digit terakhir NIK** (D-08, FR-AUTH-001), tombol `bg-[#1A284F] hover:bg-[#131d3b] rounded-xl py-3`, toggle lihat PIN, banner galat amber, tombol “Ganti unit usaha”, tautan publik **Cek status ide saya**.
5. Transisi `motion` (`AnimatePresence`, easing `[0.22,1,0.36,1]`) seperti PA.
6. Produksi (Tahap 2): login diganti OTP Telegram/Email PA (FR-AUTH-006); sesi pindah ke cookie HttpOnly server.

## 5. Unit usaha & aset brand

- `src/app/data/unitUsaha.ts` — 8 unit dari master PA: `PSJ`, `PSG`, `PSKE` (Sambu Group); `RSUP IND`, `RSUP PKB`, `RSTM`, `GHS`, `RSUP ASD` (RSUP Group). Nilai `unit` = `companyUnit` PA → dipakai sebagai `UNIT USAHA` pada master karyawan & ekspor POJS (BR-709).
- Logo unit: `src/imports/logo-ps.png`, `logo-rsup.png`, `logo-ghs.png`, `logo-rstm.png`; logo grup `Logo_Sambu_Group_transparent.png`, `Logo_SG.png`.
- Favicon: `public/favicon.svg` + `public/favicon.png` (disalin dari PA) — dipasang lewat `index.html` (svg + png + apple-touch) dan `.figma/make/site.json` (`title`, `description`, `language`, `openGraph`).

## 6. Kartu, infografis & komponen tabel

- `src/app/components/ui/AnalyticsStatCard.tsx` — port `AnalyticsStatCard` PA. Tone: navy, emerald, terracotta, slate, teal, **amber** `#C07A28`, **steel** `#475569` (tone ungu/pink PA dibuang). Sparkline SVG + `pa-card-motion`.
- `src/app/components/dashboard/SectionCard.tsx` + 5 infografis `recharts@2.15`:
  `IdeVsNilaiChart` (ComposedChart bar+line), `StatusProyekDonut` (Pie donut + legenda), `SavingPerUnitChart` (bar horizontal Rp miliar), `AgingFunnel` (funnel CSS `pa-funnel-tier`), `LeaderboardUnit` (progress bar partisipasi + logo unit).
- Dashboard memuat agregasi nyata `GET /api/dashboard?tahun=` (ringkasan 6 kartu, ide per bulan, status proyek, aging antrean, saving TERVERIFIKASI per unit BR-507, peringkat unit). Data dummy terpusat `src/app/data/demoDashboard.ts` (`LABEL_DUMMY`, `RINGKASAN`, `IDE_PER_BULAN`, `STATUS_PROYEK`, `SAVING_UNIT`, `AGING_ANTREAN`, `PERINGKAT_UNIT`) menjadi **fallback offline** (badge amber “DATA DUMMY” + banner). Komponen grafik menerima prop `data?` (default dummy). Bila tersambung → badge hijau `DATA /api · tahun X`; catatan API (mis. target saving belum ada) ditampilkan di daftar bawah.
- Port komponen PA lain: `ui/EmptyState.tsx`, `ui/TablePaginationBar.tsx` (prop `itemLabel`), `ui/DualScrollTableContainer.tsx` (scrollbar atas–bawah sinkron + `freezeHeader`), `ui/DatePickerID.tsx` (kalender Indonesia, popup `fixed` anti-terpotong).
- Audit Trail: `pages/AuditTrailPage.tsx` + `pages/audit/AuditFilterBar.tsx`; data dummy deterministik `data/demoAudit.ts` (68 baris); ekspor CSV via `xlsx` di `utils/eksporCsv.ts` (hanya Komite/Administrator), notifikasi `sonner` (`<Toaster richColors />` di `src/App.tsx`).
- Warna seri grafik memakai `--chart-santan-1…8` (8 aspek QCDSMPEI), bukan `chart-1..5` bawaan.

## 7. Pola halaman data (contoh: Master Karyawan)

- `src/app/pages/MasterKaryawanPage.tsx` — filter (`pages/master/KaryawanFilterBar.tsx`: cari, unit usaha, divisi, departemen, status aktif) + panel unggah (`pages/master/UnggahPanel.tsx` + `pages/master/UnggahHasil.tsx`: pilih `.xlsx/.xls/.csv` → base64 → `POST /api/master/karyawan/unggah` → ringkasan + daftar gagal + tautan unduh CSV) + tabel (`pages/master/KaryawanTable.tsx` memakai `DualScrollTableContainer freezeHeader`) + `TablePaginationBar`.
- Klien API: `src/app/api/klien.ts` (`panggilApi` → `ok` / `offline` / `galat`, `kueriString`, `berkasKeBase64`) dan `src/app/api/master.ts` (fungsi per modul). Pola ini dipakai ulang untuk modul berikutnya.
- Bila `/api` tidak tersedia (pratinjau statis), tampilkan **banner amber** "Server /api belum aktif" — bukan error merah.
- Tombol unggah hanya dirender untuk peran `ADMINISTRATOR`; otorisasi sebenarnya tetap di server (`E-RBAC-001`).
- Nilai `*` pada kolom PERAN CI menandai override manual Administrator (D-02).
- Form Ideation (`pages/IdeationFormPage.tsx` + `pages/ideation/{useFormIdeasi,LangkahIsi,LangkahTarget,IdeasiSukses}.tsx`) — wizard 4 langkah dengan indikator langkah, validasi per langkah, `POST /api/ide` → panel sukses IDEA CODE. "Ide Saya" (`pages/IdeSayaPage.tsx` + `pages/ideation/IdeSayaTable.tsx`) memakai `GET /api/ide`. Warna 8 aspek QCDSMPEI dipusatkan di `src/app/data/aspek.ts`.
- Penilaian Ideation (`pages/PenilaianIdeationPage.tsx` + `pages/penilaian/{AntreanNilaiTable,FormPenilaian,GateKriteria,SkorAspek,RincianIde,HasilPenilaian}.tsx` + hook `usePenilaianForm` + `konstanta.ts`) — antrean `GET /api/ide/antrean-nilai` (filter unit & belum/sudah dinilai) → layar gate (tombol Ya merah / Tidak hijau) + skor 1–5 per aspek + pratinjau NILAI & rekomendasi + kategori wajib bila ≥ 65 → `POST /api/ide/{code}/nilai`. Tombol jawaban memakai `aria-pressed`; skor memakai tombol angka (bukan slider) agar ramah keyboard.
- Implementasi (`pages/ImplementasiPage.tsx` + `pages/implementasi/{PapanKanban,PanelDetail,RingkasanProyek,TimPanel,TimGerbang,FormTransisi,BagianLessonLearned,RiwayatStatus}.tsx` + `konstanta.ts`) — papan Kanban 6 kolom (`GET /api/implementasi`, kartu memuat badge aging `normal`/`perlu_dibahas`/`wajib_diputuskan`) → klik kartu membuka panel detail (`GET /api/implementasi/{code}`) berisi ringkasan, panel tim (`POST .../tim`), form transisi status (`POST .../status`) dengan kendala penundaan & Lesson Learned penutupan, serta riwayat append-only.
- Charter & Presentasi (`pages/CharterPage.tsx` + `pages/charter/{FormCharter,FormPresentasi,SkorPilar,DaftarPresentasi}.tsx` + `useFormCharter` + `konstanta.ts`) — buka berdasarkan IDEA CODE → form charter (5 kolom wajib; simpan ulang = versi naik) + presentasi 5 pilar (tombol 1–5, pratinjau TOTAL & status BR-404, keputusan panelis) + riwayat presentasi. Form memakai `key` berbasis versi/jumlah presentasi agar state ikut segar setelah simpan.
- Poin & Hadiah (`pages/PoinBukuPage.tsx`, `PoinKatalogPage.tsx`, `PoinPenukaranPage.tsx`, `PoinKoreksiPage.tsx` + `pages/poin/{SaldoCards,BukuTable,KartuHadiah,KartuPenukaran,UsulanTertinggal,TabelUsulan,FormKoreksi}.tsx` + `konstanta.ts`) — kartu saldo 4 kotak (masuk / terpakai / ditahan / saldo), tabel buku poin (poin positif hijau, negatif merah; badge tahap), katalog dengan tombol Tukar (nonaktif bila stok habis atau saldo kurang), kartu penukaran dengan aksi Komite (Tandai Siap Diambil / Serahkan / Batalkan memakai `prompt` catatan), layar Koreksi Poin (hitung poin tertinggal dengan kotak centang per usulan + Terapkan; form koreksi manual NIK/poin ±/tahap/alasan).
- Standar Poin (`pages/PoinStandarPage.tsx` + `pages/poin/KartuStandar.tsx` + `LABEL_STANDAR` di `pages/poin/konstanta.ts`) — `/poin/standar` (menu Poin & Hadiah, hanya KOMITE/ADMINISTRATOR): kartu kuota ide berpoin (`pengaturan_sistem` via `ubahKuotaIde`) + 9 kartu parameter `standar_poin`. Editor menyesuaikan bentuk nilai JSON: **larik** (poin tim per band: Dasar/Tengah/Tertinggi), **objek** (poin orang per tahap IDE/TOLAK/SETUJU/GAGAL; bobot peran), **angka** (ambang band). Simpan per kunci → `PATCH /api/poin/standar/{kunci}`; `key` kartu memuat JSON nilai + `diperbarui_pada` agar draft ikut segar setelah simpan (BR-608 tidak retroaktif).
- Rekap & Ekspor (`pages/RekapCapaianPage.tsx`, `pages/RekapEksporPage.tsx` + `pages/rekap/{RekapProsesList,RekapBarisTable}.tsx` + `konstanta.ts`) — **Rekap Capaian CI**: pilih tahun siklus → Hitung rekap (`POST /api/rekap/hitung`) → daftar proses (`RekapProsesList`: badge DRAF/FINAL, dihitung/difinalkan oleh+pada, jumlah karyawan/baris, checksum, tombol Lihat baris & Finalisasi) → pratinjau baris internal (`RekapBarisTable`: 15 kolom dari 19 kolom internal termasuk badge STATUS internal, `DualScrollTableContainer freezeHeader`) → Finalisasi (`POST /api/rekap/final`; galat `E-VAL-001` "sudah ada rekap FINAL" ditampilkan apa adanya). **Ekspor POJS**: pilih rekap (FINAL diutamakan) + filter unit (8 unit `unitUsaha.ts`) / divisi / departemen → `POST /api/rekap/ekspor` → `XLSX.utils.aoa_to_sheet([header, ...rows])` + `XLSX.writeFile` → toast `sonner` + ringkasan nama berkas, jumlah baris, checksum, status rekap; peringatan bila rekap masih DRAF (BR-712).

- Sesi Panelis, Penilaian Akhir & Berita Acara (`pages/SesiPanelisPage.tsx`, `PenilaianAkhirPage.tsx`, `BeritaAcaraPage.tsx` + `pages/charter/{sesiKonstanta.ts,FormJadwalSesi,DaftarSesiPanel,PanelSesi,FormNilaiPanelis,FormPenilaianAkhir}.tsx`) — `/charter/presentasi`: jadwalkan sesi bertoken (KOMITE/ADMIN), filter jenis/status, kartu sesi, panel sesi (buka/tutup, tambah panelis, tandai hadir, rata skor panelis, **layar panelis** skor 1–5 dengan tombol angka `aria-pressed` + PIN 4 digit terakhir NIK, ringkasan berita acara). `/charter/penilaian-akhir`: IDEA CODE → kriteria kelompok SS/QCC-QCP + rata panelis → form nilai item 0–100 (prefill simpanan/rata) → NILAI AKHIR Σ item + band poin (badge `KELAS_BAND`), banner bila `master_kriteria_akhir` kosong. `/charter/berita-acara`: pilih sesi → panelis/kehadiran → `hasil` opsional (kosong = otomatis server) → tombol Buat (KOMITE/ADMIN).
- Laporan Hasil & Verifikasi Saving (`pages/LaporanHasilPage.tsx`, `VerifikasiSavingPage.tsx` + `pages/hasil/{FormLaporan,PanelVerifikasi}.tsx`) — `/hasil/laporan`: IDEA CODE → status laporan (badge `KELAS_STATUS_LAPORAN`), angka gross/net klaim & terverifikasi, form laporan (No. SOP/WI, tanpa saving, biaya, **komponen saving** baris dinamis, **realisasi QCDSMPEI** 8 aspek + capaian, pratinjau gross/net klien) → Simpan draf / Kirim (`E-HSL-001` + daftar `kurang[]` ditampilkan); laporan non-DRAF/KOREKSI tampil terkunci. `/hasil/verifikasi`: antrean DIKIRIM/KOREKSI/TERVERIFIKASI → panel verifikasi per komponen (nilai terverifikasi + jenis HARD/SOFT, pratinjau gross/net, catatan wajib KOREKSI → `E-HSL-002`) → tombol Minta koreksi / Verifikasi.

- Kriteria Charter & Akhir (`pages/KriteriaPage.tsx` + `pages/kriteria/EditorKelompok.tsx`) — `/referensi/kriteria` (menu Referensi): tabel read-only 5 pilar charter (Σ bobot) + dua editor item penilaian akhir (SS 9 item / QCC-QCP 11 item DMAIC) — baris dinamis (urut, tahap/grup, kode, nama, bobot 0–1), penghitung `n/target` & Σ bobot live (hijau bila 1,00), tombol Tambah/Hapus/Simpan per kelompok → `POST /api/kriteria/akhir` (RPC atomik `simpan_kriteria_akhir`); non-KOMITE/ADMIN melihat mode baca.

- Kirim ke POJS (`pages/RekapKirimPage.tsx` + `pages/rekap/KartuBatchKirim.tsx`) — `/rekap/kirim`: tahun siklus + indikator rekap FINAL (banner "finalisasi dulu" bila belum ada), form kirim (unit usaha dari 8 unit `unitUsaha.ts` atau semua unit di rekap FINAL, versi opsional) → `POST /api/rekap/kirim` → tabel hasil per unit (versi, badge `KELAS_STATUS_KIRIM`, jumlah baris, checksum, keterangan `batch baru`/`batch lama dikirim`/`sudah terkirim — idempoten`) + riwayat batch `KartuBatchKirim` (status, checksum, dikirim & status_diperbarui oleh+pada, catatan) dengan editor status verifikasi POJS (`TERKIRIM`/`DIVERIFIKASI`/`REVISI`/`DITOLAK` + catatan → `POST /api/rekap/kirim/status`); non-KOMITE/ADMIN mode baca.

## 8. Verifikasi cepat

1. Grep pola warna terlarang `(purple|violet|fuchsia|pink|indigo|rose)-[0-9]|#5B3E86|#9E3B52|#5558B8|#6E56A8` pada `src/**` → **0 hasil** (kata “ungu/pink” hanya boleh muncul di komentar/dokumen, bukan kelas/hex).
2. `pnpm install && pnpm build` (atau `npx tsc --noEmit`) di terminal ber-Node 22 + pnpm 10.34.3, atau preview Figma Make (plugin memasang dependensi otomatis saat `package.json` berubah).
3. Cek manual: `/login` → pilih unit → isi `ID Karyawan` + 4 digit terakhir → `/dashboard`; menu atas tampil; pill sub-menu muncul pada modul; `/audit-trail` hanya untuk Komite/Administrator.
