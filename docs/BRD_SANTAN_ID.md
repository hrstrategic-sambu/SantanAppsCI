# Business Requirements Document (BRD)
## SANTAN — Aplikasi Continuous Improvement (Rebuild E-SANTAN)

| Kolom | Nilai |
|---|---|
| Versi Dokumen | 1.1 (Baseline Rebuild — Fase Demo → Go-Live) — v1.0 baseline; v1.1 (31 Des 2026) mengunci Bagian 11 menjadi keputusan `D-01`…`D-09` |
| Status | Final untuk Rebuild Aplikasi SANTAN |
| Tanggal | 31 Desember 2026 |
| Sumber Kebenaran | Kode E-SANTAN (ekspor Apps Script `13 Des 2026`: `Code.gs`, `WebApp.gs`, `Index.html`, `SalinForm.gs`), spreadsheet produksi `FORM PENILAIAN + WEB (NEW).xlsx`, respons form `IDEATION FORM RSUP IND (Responses).xlsx`, rekap `data project outside scope_sample Santan.xlsx`, screenshot web app admin & form ideation |
| Sistem Terkait | **One Performance System (PA)** — khusus modul **Project Outside Job Scope (POJS) RSUP Group** (`/monitoring/project`, `/measurement/project-outside`) |
| Arsitektur | Aplikasi mandiri: **repo `hrstrategic-sambu/SantanAppsCI` + Supabase + Vercel sendiri** (terpisah dari PA) |
| Repositori | `https://github.com/hrstrategic-sambu/SantanAppsCI` |
| Tech Stack | React 19 + Vite 8 + TypeScript 5.7 + Tailwind CSS 4 (scaffold Figma Make) + `oxfmt`; pustaka pendukung mengikuti PA bila diperlukan (MUI 7/Radix, React Router 7, `xlsx`, `recharts`, `sonner`); backend Supabase (PostgreSQL/PostgREST + Storage) dan serverless `/api` di Vercel |
| Supabase Project | `vwccjyjsrbtdvfnnxurn` (MCP: `.vscode/mcp.json`) |
| Fase Pengembangan | **Fase 1 — Demo** (SANTAN berdiri sendiri, tanpa integrasi) · **Fase 2 — Go-Live** (integrasi POJS RSUP + sinkronisasi master karyawan PA) |
| Dokumen Terkait | `BRD_ID.md` (PA — konvensi & aturan proses), `PRD_SANTAN_ID.md` (v1.0 — 37 `PR-xxx`), `FRD_SANTAN_ID.md` (v1.0 — 74 `FR-xxx`), `AGENTS.md` PA (Aturan Proses End-to-End) |

---

## 0. Cara Membaca Rangkaian Dokumen

| Urutan | Dokumen | Menjawab Pertanyaan | Kode ID |
|---|---|---|---|
| 1 | **BRD_SANTAN_ID.md** (dokumen ini) | *Mengapa* SANTAN dibangun, *siapa* pemangku kepentingan, *aturan bisnis* apa yang tidak boleh dilanggar | `BO-xx`, `BR-xxx` |
| 2 | `PRD_SANTAN_ID.md` | *Apa* produk yang dibangun: peran, modul, fitur, alur pengguna, rencana rilis | `PR-xxx` |
| 3 | `FRD_SANTAN_ID.md` | *Bagaimana* tepatnya sistem berperilaku: state machine, formula, skema tabel, API, validasi, kriteria uji | `FR-<MODUL>-xxx` |

**Aturan keterlacakan:** setiap `PR-xxx` merujuk ≥1 `BR-xxx`; setiap `FR-xxx` merujuk ≥1 `PR-xxx`.

**Prioritas bila terjadi konflik:**
1. Aturan Bisnis di BRD (`BR-xxx`) — tidak boleh dilanggar.
2. Perilaku E-SANTAN yang terdokumentasi `[EKSISTING-SANTAN]` — wajib direplikasi kecuali disebut lain.
3. Deskripsi produk di PRD.

**Label penting:**
- `[EKSISTING-SANTAN]` — perilaku aplikasi E-SANTAN (Apps Script) saat ini; rebuild **wajib** mereplikasi (formula, ambang, urutan status, validasi).
- `[EKSISTING-POJS]` — perilaku modul Project Outside Job Scope di One Performance System yang **tidak boleh diubah** oleh SANTAN.
- `[FASE-DEMO]` — dikerjakan pada tahap demo (SANTAN mandiri).
- `[FASE-GO-LIVE]` — dikerjakan saat integrasi resmi ke POJS RSUP.
- `[ASUMSI]` — asumsi v1.0 yang **sudah dikunci** menjadi keputusan `D-xx` di Bagian 11 (31 Des 2026). Penanda lama dipertahankan hanya sebagai jejak; acuan yang berlaku adalah `D-xx`.

---

## 1. Ringkasan Eksekutif

**SANTAN** adalah aplikasi web internal Continuous Improvement (CI) yang merupakan **rebuild** dari **E-SANTAN** (saat ini berjalan di Google Apps Script + Google Sheets + Google Form + Looker Studio). SANTAN mendigitalkan seluruh siklus CI *end-to-end*:

**Pelatihan & Ideation** (form 4 langkah + Cek NIK) → **Penilaian Ideation** (kriteria gugur + skoring 3 aspek) → **Tindak Lanjut Implementasi** (papan Kanban: Antrian → Dijalankan → Selesai / Ditunda / Ditutup) → **Project Charter & Presentasi Panelis** (QCC/QCP) → **Penilaian Akhir** (kriteria SS 9 item / QCC-QCP 11 item DMAIC) → **Laporan Hasil & Saving** (klaim → verifikasi Komite/Finance, HARD/SOFT) → **Poin & Hadiah** (Buku Poin, katalog hadiah, penukaran) → **Dashboard/Leaderboard** → **Rekap Nilai CI per Karyawan**.

Keluaran akhir SANTAN adalah **rekap capaian CI per karyawan per KODE KPI** (PERAN, DEFINISI PERAN, KODE, INDIKATOR PENILAIAN, DEFINISI, NILAI, BOBOT, TARGET, SCORE, DATA PENDUKUNG). Rekap inilah yang selama ini harus **diunggah manual ke modul Project Outside Job Scope (POJS) RSUP Group** di One Performance System dalam bentuk file Excel. Pada fase Go-Live, rekap tersebut dikirim/diekspor SANTAN dalam **format 16 kolom** yang siap diunggah ke POJS, sehingga upload manual Excel dapat dihentikan.

**Keputusan arsitektur yang sudah ditetapkan pemilik proses:**
1. SANTAN adalah **aplikasi mandiri** dengan **repo, Supabase, dan Vercel sendiri** (terpisah dari PA) — termasuk untuk versi demo.
2. **Fase Demo belum memerlukan integrasi** ke PA/POJS.
3. Integrasi ke POJS RSUP dikerjakan pada **Fase Go-Live**.
4. **Master karyawan** untuk Fase Demo diunggah dari **data master karyawan One Performance System** (fitur upload Excel di SANTAN).
5. Kolom **`STATUS`** pada POJS adalah status approval POJS → **tidak diperlukan di SANTAN**.
6. Kolom **`TOTAL NILAI`** (Σ SCORE per karyawan) dan **`FINAL SCORE`** (TOTAL NILAI × bobot modul POJS) dihitung **di POJS**, bukan di SANTAN.

---

## 2. Latar Belakang & Masalah

### 2.1 Kondisi saat ini `[EKSISTING-SANTAN]`
E-SANTAN berjalan di **Google Apps Script (V8)** dengan **Google Sheets sebagai database**, Google Form sebagai kanal pengusulan ide, Google Drive untuk dokumen/bukti, dan **Looker Studio** sebagai dashboard. Data produksi yang ditemukan pada berkas referensi: 193 ide (67 dinilai, 126 belum), 257 respons form unit RSUP Industri, 440 baris rekap POJS, 24 baris Buku Poin, 5.889 karyawan pada sheet `MASTER KARYAWAN`, serta 9.629 baris master HR (`UPDATE TK`). Spreadsheet memiliki **31 sheet** dengan peran berbeda-beda (form, penilaian, status, tim, charter, persetujuan, sesi, panelis, penilaian akhir, laporan, saving, poin, hadiah, pengingat, dokumen, dashboard).

### 2.2 Masalah utama
| # | Masalah | Dampak |
|---|---|---|
| M1 | **Otorisasi memakai "kode akses" teks 8 karakter per departemen** (`AKSES WEB`), bukan identitas & peran terverifikasi | Tidak ada jejak siapa sebenarnya yang menilai; kode bisa dibagikan; tidak ada kewenangan berjenjang |
| M2 | **Tidak ada audit trail standar** (hanya sebagian tercatat di `RIWAYAT STATUS`) | Sulit membuktikan siapa mengubah nilai/status/poin |
| M3 | **Master karyawan ganda** (`MASTER KARYAWAN` 5.889 baris di E-SANTAN vs `UPDATE TK` 9.629 baris milik HR) | Nama/dept tidak konsisten antar modul |
| M4 | Nilai & status tersebar di banyak sheet; ketergantungan rumus array & `IMPORTRANGE` (diganti `SalinForm.gs`) | Rawan rusak saat baris/rumus berubah; performa lambat |
| M5 | Dashboard bergantung pada **Looker Studio eksternal** | Tidak bisa dikendalikan dari aplikasi; tidak ada kontrol akses granular |
| M6 | **Tidak ada integrasi** ke One Performance System | Capaian CI harus direkap manual lalu **diunggah manual** (Excel) ke POJS RSUP Group |
| M7 | Upload manual POJS **rawan typo/duplikat**, normalisasi nama/divisi/departemen dilakukan manual, tanpa jejak asal data | Nilai CI berisiko salah; revisi berulang |
| M8 | Aplikasi bergantung pada ekosistem Google (Sheets/Form/Drive) | Sulit dikembangkan, diuji, dan dirilis seperti aplikasi web modern |

### 2.3 Peluang
SANTAN dibangun ulang dengan stack modern (React + Vite + Supabase + Vercel) agar: (a) aturan bisnis CI berjalan sebagai **kode teruji** (bukan rumus spreadsheet), (b) hak akses berbasis **identitas & peran**, (c) seluruh perubahan terekam **audit trail**, (d) rekap CI dapat **dihasilkan otomatis dalam format POJS**.

---

## 3. Tujuan Bisnis & Sasaran Terukur

| Kode | Tujuan Bisnis | Ukuran Keberhasilan |
|---|---|---|
| **BO-01** | Satu sumber kebenaran data CI (ide, proyek, tim, penilaian, saving, poin) | Seluruh modul memakai satu database; tidak ada lagi rekap manual terpisah |
| **BO-02** | Penilaian CI transparan dan dapat diaudit | 100% aksi penilaian/status/poin menyimpan pelaku + waktu + nilai sebelum-sesudah |
| **BO-03** | Menghasilkan rekap capaian CI per karyawan dalam **format siap unggah POJS (16 kolom)** | Rekap dihasilkan 1 klik; lolos parser POJS tanpa perbaikan manual |
| **BO-04** | Menghilangkan upload Excel manual di POJS RSUP (Go-Live) | Pengiriman data dari SANTAN langsung membentuk antrean Verifikator POJS |
| **BO-05** | Konsistensi data karyawan dengan One Performance System | ≥ 99% baris rekap cocok `ID KARYAWAN + UNIT USAHA + NAMA + DIVISI + DEPARTEMEN` terhadap master PA |
| **BO-06** | Partisipasi & pelatihan CI terukur | Rasio partisipasi, jumlah peserta pelatihan, kelulusan post-test tersedia per unit/divisi/departemen |
| **BO-07** | Migrasi data E-SANTAN tanpa kehilangan data (Zero-Data-Loss) | Seluruh ide, penilaian, tim, charter, laporan saving, poin, hadiah terbawa dan dapat dibaca |
| **BO-08** | Siklus tahunan CI terkendali sampai cutoff | Rekap tahunan memakai batas waktu **s.d. bulan November** sesuai definisi indikator |

---

## 4. Ruang Lingkup

### 4.1 Dalam lingkup (In Scope)

**A. Modul aplikasi SANTAN**
1. **Master Karyawan** — upload/import Excel dari master karyawan PA, validasi, penelusuran perubahan. `[FASE-DEMO]`
2. **Form Ideation** — wizard 4 langkah (Identitas + Cek NIK, Masalah, Usulan, Target QCDSMPEI), draft, unggah dokumentasi masalah (maks 5 MB), "Cek status ide saya" (publik tanpa login). `[KEDUA-FASE]`
3. **Penilaian Ideation** — kriteria gugur (gate) + skoring 3 aspek berbobot, rekomendasi & kategori proyek. `[KEDUA-FASE]`
4. **Implementasi (Tindak Lanjut)** — papan Kanban 6 kolom, aging antrean, pembentukan tim, penundaan/penutupan + Lesson Learned. `[KEDUA-FASE]`
5. **Project Charter & Persetujuan** — charter QCC/QCP, penilaian charter oleh panelis, keputusan presentasi. `[KEDUA-FASE]`
6. **Penilaian Akhir** — kriteria SS (9 item) dan QCC/QCP (11 item DMAIC), nilai akhir & poin tim. `[KEDUA-FASE]`
7. **Hasil & Saving** — laporan hasil tim, realisasi target QCDSMPEI, komponen saving, verifikasi Komite/Finance. `[KEDUA-FASE]`
8. **Poin & Hadiah** — Standar Poin, Buku Poin (append-only), saldo & buku besar, katalog hadiah, permintaan penukaran. `[KEDUA-FASE]`
9. **Jadwal & Berita Acara** — sesi presentasi charter & penilaian akhir, token/QR panelis, tanda tangan, berita acara. `[KEDUA-FASE]`
10. **Dashboard & Leaderboard** — metrik ide, status proyek, saving terverifikasi, partisipasi, kontribusi per departemen, lead time. `[KEDUA-FASE]`
11. **Dokumen & Template** — daftar materi/template/panduan/referensi per peran. `[KEDUA-FASE]`
12. **Pengaturan** — kriteria charter & kriteria akhir, standar poin, pengingat (SLA), akses & peran, master unit/departemen. `[KEDUA-FASE]`
13. **Rekap & Ekspor POJS** — menghasilkan rekap capaian CI per karyawan per KODE KPI dan **ekspor Excel 16 kolom siap unggah ke POJS**. `[KEDUA-FASE]` dengan pengiriman otomatis `[FASE-GO-LIVE]`

**B. Integrasi** `[FASE-GO-LIVE]`
- Pengiriman rekap ke One Performance System (modul POJS RSUP Group) dengan idempotensi dan pelacakan status kirim.
- Sinkronisasi master karyawan dari PA (menggantikan upload manual).

### 4.2 Di luar lingkup (Out of Scope)
- Perubahan modul PA selain POJS (KPI Business, KPI Individu, SMART Goals, Appraisal Form, Managerial Skill, Inter-Department Feedback, Kalibrasi, Management Interview, Login/OTP PA).
- Perubahan **varian Sambu Group** pada POJS (`resolveProjectScheme` = `standard`) — SANTAN hanya menyuplai varian **`rsup_group`**.
- Perhitungan `TOTAL NILAI`, `FINAL SCORE`, dan `STATUS` approval di SANTAN (milik POJS).
- Payroll/penggajian; pembayaran hadiah (penukaran hanya dicatat statusnya).
- Aplikasi HR (`UPDATE TK`) sebagai sumber data resmi — hanya dipakai sebagai referensi historis.

### 4.3 Batasan & ketergantungan
- Fase Demo **tidak** terhubung ke Supabase/Vercel PA dan tidak memanggil API PA.
- Fase Go-Live bergantung pada: ketersediaan master karyawan PA, modul aktivasi/jadwal PA (POJS hanya bisa diproses pada rentang tanggal Module Activation), scoring setting unit POJS.

---

## 5. Pemangku Kepentingan & Peran

### 5.1 Peran pengguna di SANTAN (target desain)
| Peran | Kewenangan utama |
|---|---|
| **Karyawan / Pengusul** | Mengisi Form Ideation, melihat status idenya ("Cek status ide saya"), melihat saldo poin & menukar hadiah, mengunduh dokumen publik |
| **PIC Departemen / CI Advocate** | Menilai ide (gate + skor) untuk departemennya, mengelola tindak lanjut (jalankan/tunda/tutup), membentuk tim, mengisi Project Charter, mengisi Laporan Hasil |
| **Panelis** | Memberi skor penilaian charter / penilaian akhir melalui sesi bertoken (QR) + verifikasi 4 digit NIK |
| **Komite CI** (di sistem lama E-SANTAN: "SUPERADMIN — Komite CI, semua dept") | Menjadwalkan presentasi/penilaian, menetapkan nilai akhir konsensus, memverifikasi saving, mengatur Standar Poin, katalog hadiah, kriteria, dokumen, pengingat, koreksi poin |
| **Finance** (dapat digabung dengan Komite) | Memverifikasi komponen saving (nilai terverifikasi, HARD/SOFT) |
| **Administrator / HR ICF** | Upload master karyawan, konfigurasi unit/departemen, parameter sistem, ekspor/kirim ke POJS |
| **Atasan berjenjang** (GM/Director/BOD) | Melihat dashboard & capaian CI pada cakupan unit/divisi/departemennya |

Cakupan lihat data proyek CI di SANTAN ditetapkan terpisah di §5.4.

### 5.2 Pemetaan peran ke data master PA `[FASE-DEMO]`
Master karyawan yang diunggah (format PA) memuat `Role` dan `Groupings`. Kewenangan berjenjang SANTAN mengikuti aturan PA (`AGENTS.md` Bagian I.4): **Role + Groupings**, bukan teks jabatan:
- `Groupings` = `Operasional`, `Ka./Wa.Ka.Seksi`, `Ka./Wa.Ka.Bagian`, `Ka./Wa.Ka.Dept`, `Ka./Wa.Ka.Div ke atas`.
- Level kewenangan: Director (per Group) → GM (per Unit Usaha) → Divisi → Departemen → Bagian → di bawah Bagian (hanya diri sendiri + rantai approval).
- `Role` sistem PA: `Employee`, `Supervisor`, `GM`, `HR Unit`, `HR ICF`, `Director`, `BOD`, `Administrator`.

### 5.3 Keterkaitan dengan peran POJS
| Aktor POJS | Kaitan dengan SANTAN |
|---|---|
| **Verifikator POJS** — *Komite, PIC CI Unit Usaha* (flag `isProjectVerifier`, cakupan `projectVerifierUnits`) | Orang yang sama dengan **Komite CI / PIC CI Unit Usaha** di SANTAN; menjadi verifikator data rekap yang dikirim SANTAN |
| **Approver 1 / Approver 2** POJS (`Reg No AP1` / `Reg No AP2`) | Tetap di PA; SANTAN tidak mengelola persetujuan POJS |
| **HR ICF / Administrator** PA | Pengelola data master; pemberi izin integrasi |

### 5.4 Cakupan lihat data proyek CI per role aplikasi

| Role aplikasi | Cakupan lihat |
|---|---|
| `KARYAWAN` | Hanya data proyek CI miliknya sendiri. |
| `PIC_DEPARTEMEN` | Seluruh data proyek CI dari karyawan dalam departemennya sendiri, di dalam unit usahanya. |
| `CI_ADVOCATE` | Seluruh data proyek CI dari karyawan dalam divisinya sendiri, di dalam unit usahanya. |
| `PANELIS` | Seluruh data proyek CI dari karyawan dalam unit usahanya sendiri. |
| `KOMITE` | Seluruh data proyek CI dari karyawan dalam unit usahanya sendiri. |
| `FINANCE` | Seluruh data proyek CI dari karyawan dalam unit usahanya sendiri. |
| `ADMINISTRATOR` | Seluruh data proyek CI di semua unit usaha. |

Cakupan ini berlaku untuk ide, penilaian, status ide/proyek, dan data proyek CI terkait. Server memverifikasi identitas dan penempatan organisasi pengguna; kesamaan nama departemen atau divisi di unit usaha lain tidak memberi akses.

Hak lihat tidak memberikan hak menilai, menyetujui, memverifikasi, atau mengubah data. Kewenangan atasan berjenjang tetap mengikuti §5.2, sedangkan izin melakukan tindakan tetap mengikuti BR-103 dan BR-105.

---

## 6. Proses Bisnis End-to-End

### 6.1 Alur utama
| Tahap | Aktivitas | Aktor | Keluaran |
|---|---|---|---|
| T0 | **Master & konfigurasi**: upload master karyawan (format PA), master unit/departemen, kriteria charter & kriteria akhir, standar poin, katalog hadiah, pengingat | Administrator / Komite CI | Data referensi siap |
| T1 | **Pelatihan CI** (peserta, post-test, feedback) | CI Advocate / Komite | Kehadiran, nilai post-test, umpan balik |
| T2 | **Pengusulan ide** (Form Ideation 4 langkah, `Cek NIK`, draft, dokumentasi maks 5 MB, target QCDSMPEI) | Karyawan | Ide dengan `IDEA CODE` (mis. `ID-2026-DRP-07`) |
| T3 | **Penilaian ide**: kriteria gugur → skoring 3 aspek → `NILAI` → rekomendasi → `KATEGORI PROJECT` (SS/QCC/QCP) | PIC Dept / CI Advocate | `DATA PENILAIAN` |
| T4 | **Tindak lanjut**: ide nilai ≥ 65 masuk **ANTRIAN**; jalankan/tunda/tutup; bentuk tim; charter (QCC/QCP) & presentasi; keputusan panelis | PIC Dept, Komite, Panelis | `STATUS IMPLEMENTASI`, `TIM PROYEK`, `PROJECT CHARTER`, `PERSETUJUAN` |
| T5 | **Penilaian akhir** setelah proyek `SELESAI` (kriteria SS / QCC-QCP), nilai akhir konsensus | Panelis, Komite | `PENILAIAN AKHIR`, poin tim |
| T6 | **Laporan hasil & saving**: realisasi target QCDSMPEI, komponen saving, pengiriman; verifikasi Komite/Finance | Tim, Komite/Finance | `LAPORAN HASIL` status `TERVERIFIKASI` |
| T7 | **Poin & hadiah**: Buku Poin (IDE, CHARTER, GAGAL, HASIL), saldo, penukaran hadiah | Sistem, Komite, Karyawan | `BUKU POIN`, `PENUKARAN HADIAH` |
| T8 | **Rekap capaian CI per karyawan per KODE KPI** (16 KODE; NILAI/BOBOT/TARGET/SCORE) | Sistem | Rekap internal (19 kolom) |
| T9 | **Ekspor 16 kolom → POJS**: file Excel siap unggah `[FASE-DEMO]`; pengiriman otomatis ke POJS RSUP `[FASE-GO-LIVE]` | Administrator / Komite | Baris POJS per `ID KARYAWAN + UNIT USAHA` |
| T10 | **Persetujuan POJS** (di PA, tidak diubah): `Draft → Submitted → Verifikator → Approver 1 → Approver 2 → Approved` | Verifikator POJS, AP1, AP2 | `FINAL SCORE` di POJS |

### 6.2 Alur nilai CI (dari proyek ke angka)
1. Data operasional CI terkumpul di SANTAN: **progres proyek**, **kehadiran/pelatihan**, **nilai post-test**, **umpan balik pelatihan**, **jumlah ide**.
2. Untuk setiap karyawan ditentukan **PERAN** (`CIS2`, `CIS1`, `CIA1`, `NON1`, `NON2`) dan daftar **KODE KPI** yang menjadi tanggung jawabnya (Lampiran A).
3. Sistem menghitung `NILAI` per KODE sesuai **METODE PENGUKURAN**, lalu `SCORE = formula(KODE)` dengan `NILAI`, `TARGET`, `BOBOT`.
4. Rekap berisi satu baris per (`ID KARYAWAN`, `KODE KPI`); `TOTAL NILAI` (Σ SCORE) dan `FINAL SCORE` **tidak** dihasilkan SANTAN — keduanya dihitung POJS.
5. Batas waktu capaian: **s.d. bulan November** tahun berjalan (sesuai definisi indikator `CIS1-*`, `CIS2-*`, `CIA1-*`).

### 6.3 Titik integrasi POJS (posisi SANTAN)
```
SANTAN (sumber data CI)                One Performance System (PA)
──────────────────────                 ────────────────────────────
Master Karyawan (upload dari PA) ─────► (referensi ID KARYAWAN, NAMA, UNIT USAHA, DIVISI, DEPARTEMEN)
Rekap 16 kolom ──────────────────────► /monitoring/project (tab RSUP Group)
                                        pa_rsup_project_rows_v1  ← baris rekap
                                        Konfirmasi Data → batch per Unit Usaha
                                        Verifikator (Komite/PIC CI Unit) → AP1 → AP2
                                        FINAL SCORE = (Σ SCORE) × bobot modul POJS
```

---

## 7. Aturan Bisnis (`BR-xxx`)

### 7.1 Akses & kewenangan (`BR-1xx`)
| Kode | Aturan |
|---|---|
| **BR-101** | Akses SANTAN memakai **identitas karyawan terverifikasi** (NIK/ID Karyawan) dan peran, **bukan kode akses teks** seperti E-SANTAN. `[FASE-DEMO]` boleh memakai sesi internal aplikasi; `[FASE-GO-LIVE]` memakai sesi/OTP yang terverifikasi server. |
| **BR-102** | Kewenangan berjenjang mengikuti **Role + Groupings** dari master karyawan PA (Director per Group → GM per Unit → Divisi → Departemen → Bagian; di bawah Bagian hanya diri sendiri + rantai approval). Tidak boleh ditentukan dari teks nama jabatan. |
| **BR-103** | Penilaian ide hanya boleh dilakukan oleh pengguna yang berwenang atas **departemen ide** tersebut (setara "kode akses per dept" pada E-SANTAN); pengguna dengan cakupan semua departemen (Komite CI) boleh menilai semua departemen. |
| **BR-104** | Hak lihat data proyek CI mengikuti matriks role aplikasi di §5.4. Untuk role `KARYAWAN`, akses lihat terbatas pada data miliknya sendiri. |
| **BR-105** | Aksi Komite (nilai akhir, verifikasi saving, standar poin, katalog hadiah, koreksi poin, jadwal) hanya untuk peran **Komite CI**; aksi Finance hanya untuk verifikasi saving. |
| **BR-106** | Setiap akses/aksi wajib dicek di server (bukan hanya menyembunyikan menu di klien). |

### 7.2 Master karyawan & master CI (`BR-2xx`) `[FASE-DEMO]`
| Kode | Aturan |
|---|---|
| **BR-201** | Master karyawan diunggah dari **master karyawan One Performance System** melalui fitur **Upload Master Karyawan** (Excel). |
| **BR-202** | Format kolom baku (urutan & nama) mengikuti import PA: `No; Reg No; ID Karyawan; Nama; Divisi; Departement; Bagian; Jabatan; Joindate; No Telegram; Corporate Email; Reg No AP1; Reg No AP2; Role; Groupings; Status Karyawan; Keterangan Status Karyawan; Tgl Efektif` — ditambah kolom **`Unit Usaha`** (lihat BR-203). |
| **BR-203** | `Unit Usaha` wajib tersedia karena POJS membutuhkan kolom `UNIT USAHA`. Bila file master PA tidak memuat unit, gunakan kolom tambahan pada template upload atau pemetaan dari master unit. `[D-01]` — kolom `Unit Usaha` **wajib** pada template upload (kolom ke-19, Lampiran E); baris tanpa `Unit Usaha` **ditolak** dengan nomor baris; pemetaan dari master unit hanya saran isi yang wajib dikonfirmasi Administrator. |
| **BR-204** | Kunci unik karyawan = **`ID Karyawan`** (= `NIK` di SANTAN = `ID KARYAWAN` di POJS). Baris dengan `ID Karyawan` duplikat **ditolak** dan dilaporkan nomor barisnya. |
| **BR-205** | Semua tanggal (Joindate, Tgl Efektif) memakai format **`DD/MM/YYYY`**. |
| **BR-206** | `Nama`, `Divisi`, `Departement`, `Bagian`, `Jabatan` dari master menjadi **rujukan utama**; nilai dari form ide yang berbeda (typo) dinormalisasi mengikuti master (perilaku POJS: "data database sistem menjadi rujukan utama"). |
| **BR-207** | Hanya karyawan berstatus aktif (`Status Karyawan`) yang diikutsertakan dalam rekap capaian; karyawan nonaktif dipertahankan datanya tetapi tidak dihitung. |
| **BR-208** | Upload master bersifat **aditif/upsert**; dilarang menghapus data transaksi yang mereferensikan karyawan. Penghapusan hanya lewat aksi eksplisit Administrator dengan konfirmasi dua tahap. |
| **BR-209** | Master KPI CI (16 KODE; Lampiran A) bersifat **data referensi terkelola**: PERAN, DEFINISI PERAN, KODE, INDIKATOR PENILAIAN, DEFINISI, BOBOT, TARGET DEFAULT, SATUAN, METODE PENGUKURAN, ATURAN. Perubahan hanya oleh Administrator/Komite dan tercatat di audit. |

### 7.3 Pengusulan & penilaian ide (`BR-3xx`) `[EKSISTING-SANTAN]`
| Kode | Aturan |
|---|---|
| **BR-301** | Form ideation terdiri dari 4 langkah: **1) Identitas** (`NIK` + tombol **Cek NIK** mengisi otomatis Nama/Divisi/Departemen), **2) Masalah** (Judul Rekomendasi Perbaikan, Scope Area, Deskripsi Kondisi Saat Ini, Dampak Masalah, Dokumentasi Masalah opsional maks **5 MB** foto/PDF), **3) Usulan** (Penyebab/Akar Masalah, Usulan Perbaikan, Perkiraan Biaya opsional), **4) Target** (pilih aspek **QCDSMPEI**: Quality, Cost, Delivery, Safety, Morale, Productivity, Environment, Image; minimal 1 aspek, isi target per aspek). |
| **BR-302** | Form mendukung **draft**, `Hapus Draft`, dan tautan **"Cek status ide saya"** (publik, tanpa login). |
| **BR-303** | Ide diberi **IDEA CODE** unik berformat `ID-<tahun>-<dept>-<urut>` (contoh `ID-2026-DRP-07`). |
| **BR-304** | **Kriteria gugur (gatekeeper)** — 4 kriteria aktif: `K3 (Safety)`, `Komplain Fasilitas`, `Kebijakan & Regulasi Perusahaan`, `Sekadar 'Restorasi' (Fungsi Semula)`; *Plagiat/Duplikasi Ilegal* **nonaktif**. Jawaban tiap kriteria `Ya`/`Tidak`. Bila ada 1 jawaban `Ya` → `GUGUR - TIDAK LANJUT SKORING` → `TIDAK DIREKOMENDASIKAN`. |
| **BR-305** | **Skoring 3 aspek (1–5)** berbobot: Problem Definition **30%**, Impact & Scope **30%**, ROI sederhana **40%**. `NILAI = round( Σ(skor × bobot) / 5 × 100 , 1 desimal)`. |
| **BR-306** | **Ambang rekomendasi**: `NILAI ≥ 80` → **DIREKOMENDASIKAN**; `65 ≤ NILAI < 80` → **PERLU REVISI / PEMATANGAN IDE**; `NILAI < 65` → **TIDAK DIREKOMENDASIKAN**. |
| **BR-307** | **KATEGORI PROJECT** (`SS`, `QCC`, `QCP`) wajib diisi bila `NILAI ≥ 65`; boleh kosong bila gagal/gugur. |
| **BR-308** | Penilaian ulang oleh reviewer lain menimpa baris penilaian ide yang sama (menyimpan reviewer terakhir, tanggal, sumber); riwayat tetap terekam di audit. |
| **BR-309** | Ide dengan `NILAI ≥ 65` **otomatis masuk antrean** tindak lanjut (`ANTRIAN`). |

### 7.4 Tindak lanjut implementasi (`BR-31x`) `[EKSISTING-SANTAN]`
| Kode | Aturan |
|---|---|
| **BR-311** | Status tindak lanjut: **`ANTRIAN` → `DIJALANKAN` → `SELESAI`**, atau **`DITUNDA` / `DITUTUP`**. Papan menampilkan 6 kelompok: `ANTRIAN`, `PERSIAPAN & PERSETUJUAN`, `DIJALANKAN`, `SELESAI`, `DITUNDA`, `DITUTUP`. |
| **BR-312** | `SELESAI` hanya boleh dari `DIJALANKAN`. |
| **BR-313** | `DITUNDA` wajib memilih **kendala**: `Anggaran`, `Material / sparepart`, `Orang / SDM`, `Butuh dept lain`, `Lainnya` (bila `Lainnya` wajib catatan). |
| **BR-314** | `DITUTUP` wajib **alasan** penutupan, dan ide berstatus `DITUTUP` wajib melengkapi **Lesson Learned** (penyebab: `Teknis tidak memungkinkan`, `Biaya / anggaran`, `SDM / waktu`, `Prioritas berubah`, `Ditolak panelis / pimpinan`, lainnya; uraian kejadian, pelajaran, rekomendasi, link dokumen). |
| **BR-315** | **Gerbang persetujuan**: ide kategori **QCC/QCP** tidak dapat `DIJALANKAN` sebelum **`DISETUJUI`** panelis (presentasi proposal); **SS** tidak memerlukan persetujuan panelis. |
| **BR-316** | **Gerbang tim**: seluruh kategori tidak dapat `DIJALANKAN` pertama kali sebelum **tim lengkap**. Susunan tim: `CI SPONSOR` (wajib 1), `CI ADVOCATE` (opsional 1), `KETUA` (wajib 1), `ANGGOTA` (maks 20), `AHLI PENDUKUNG` (maks 10). Ukuran inti (Ketua + Anggota): **SS 1–3**, **QCC 3–8**, **QCP 3–10**. |
| **BR-317** | **Aging antrean**: antre **> 3 bulan** ditandai "perlu dibahas"; **> 6 bulan** ditandai "wajib diputuskan". |
| **BR-318** | Setiap perubahan status wajib punya **catatan** (opsyonal bila status sama) dan tercatat di riwayat (tanggal, IDEA CODE, dari → ke, catatan, oleh, kendala). |
| **BR-319** | Ide yang pernah `DIJALANKAN` lalu `DITUTUP` dicatat sebagai **GAGAL** untuk keperluan poin (lihat BR-605). |

### 7.5 Project Charter, presentasi, dan penilaian akhir (`BR-4xx`) `[EKSISTING-SANTAN]`
| Kode | Aturan |
|---|---|
| **BR-401** | **Charter wajib** untuk kategori **QCC/QCP** (`KATEGORI_CHARTER = QCC, QCP`); SS tidak wajib. |
| **BR-402** | Isi charter wajib: `Business Case`, `Peluang / Masalah`, `Goal Statement (Sasaran)`, `Project Scope`, `Target Selesai`; opsional: `Target Mulai`, `Milestone/Tahapan`, `Link Presentasi`. |
| **BR-403** | **Skor charter** memakai 5 pilar: Ketajaman Judul & Analisis Tema **20%**, Formulasi Target (SMART) **20%**, Kelayakan & Komposisi Tim **15%**, Rencana Kerja & Time Schedule (5W2H, DMAIC) **20%**, Potensi Benefit & Prediksi Risiko **25%**. Nilai tiap pilar = `bobot × skor(1–5) × 20`; total 0–100. |
| **BR-404** | **Status skor charter**: `> 85` → `APPROVED (High Potential)`; `70–85` → `APPROVED (Standard)`; `50–69` → `REVISED`; `< 50` → `REJECTED / DROP`. Keputusan presentasi: `DIJADWALKAN`, `DISETUJUI`, `REVISI`, `DITOLAK`. |
| **BR-405** | Presentasi charter dapat berulang (dicatat **presentasi ke-1, ke-2, …**); keputusan terakhir yang berlaku. |
| **BR-406** | **Penilaian akhir** dilakukan setelah proyek `SELESAI`. Kriteria: **SS 9 item** (4 grup: Kualitas Ide & Orisinalitas, Pengembangan & Kreativitas Solusi, Dampak Hasil & Standarisasi) dan **QCC/QCP 11 item** dalam 5 tahap **DMAIC** (DEFINE, MEASURE, ANALYZE, IMPROVE, CONTROL). `Nilai tiap item = bobot × skor(1–5) × 20`; total 0–100. |
| **BR-407** | Panelis memberi skor melalui sesi penilaian bertoken (QR) dengan verifikasi **nama panelis + 4 digit NIK**; pengiriman ulang oleh panelis yang sama mengganti skor sebelumnya. |
| **BR-408** | **Nilai akhir konsensus** ditetapkan Komite CI dan menjadi dasar poin tim. Pemetaan poin tim: `> 84,9` → poin tertinggi; `70–84,9` → poin tengah; `< 70` → poin dasar. |
| **BR-409** | Nilai akhir baru bisa dicatat bila sesi penilaian akhir sudah dijadwalkan (kecuali nilai akhir sudah ada sebelumnya). |
| **BR-410** | **Berita Acara** per sesi (presentasi charter / penilaian akhir) memuat tim, kriteria, skor tiap panelis, tanda tangan panelis, dan hasil resmi; dihasilkan dari aplikasi (bukan dokumen manual). |

### 7.6 Laporan hasil & saving (`BR-5xx`) `[EKSISTING-SANTAN]`
| Kode | Aturan |
|---|---|
| **BR-501** | Laporan hasil hanya dibuka setelah **nilai akhir** tersimpan dan proyek `SELESAI`. |
| **BR-502** | Status laporan: **`DRAF` → `DIKIRIM` → `TERVERIFIKASI` / `KOREKSI`**. Laporan berstatus `DIKIRIM` tidak dapat diubah tim; `TERVERIFIKASI` terkunci permanen. |
| **BR-503** | Syarat kirim laporan: `No. SOP / WI` terisi; **realisasi target** minimal 1 aspek dengan `sebelum` & `sesudah` (aspek `Quality, Cost, Delivery, Safety, Morale, Productivity, Environment, Image`, capaian `TERCAPAI / SEBAGIAN / BELUM`); bila **tidak** "tanpa saving finansial": minimal 1 **komponen saving** dengan `dasar perhitungan` dan `Link data / perhitungan`. |
| **BR-504** | `Gross Klaim = Σ klaim komponen`; `Net Klaim = Gross Klaim − Biaya Implementasi − Biaya Rutin (tahun 1)`. |
| **BR-505** | Verifikasi oleh Komite/Finance: keputusan `TERVERIFIKASI` atau `KOREKSI` (catatan **wajib** untuk `KOREKSI`); verifikator & tanggal wajib. Pada `TERVERIFIKASI`, setiap komponen dinilai `nilai terverifikasi` dan jenis `HARD` / `SOFT`. |
| **BR-506** | `Net Terverifikasi = Σ nilai terverifikasi − Biaya Implementasi − Biaya Rutin`. **Jenis saving**: `NON-FINANSIAL` (tanpa saving / semua 0), `HARD` (semua komponen terverifikasi > 0 berjenis HARD), `SOFT` (semua SOFT), `CAMPURAN`. |
| **BR-507** | **Hanya saving `TERVERIFIKASI`** yang dipakai untuk laporan, dashboard, dan angka capaian CI. |

### 7.7 Poin & hadiah (`BR-6xx`) `[EKSISTING-SANTAN]`
| Kode | Aturan |
|---|---|
| **BR-601** | **Buku Poin bersifat append-only**: kesalahan tidak diedit, melainkan dikoreksi dengan baris `KOREKSI` (tercatat pelaku, alasan, tanggal). |
| **BR-602** | Tahap perolehan poin: **`IDE`** (pengusul; ide `DIREKOMENDASIKAN`/`PERLU REVISI`), **`CHARTER`** (QCC/QCP disetujui/ditolak), **`GAGAL`** (pernah dijalankan lalu ditutup), **`HASIL`** (nilai akhir + laporan `TERVERIFIKASI`). |
| **BR-603** | **Standar poin tim** (default, dapat diubah Komite): `SS` = 10/20/30; `QCC` = 100/150/200; `QCP` = 150/200/250 untuk skor `< 70` / `70–84,9` / `> 84,9`. |
| **BR-604** | **Bobot peran**: `KETUA` 3, `ANGGOTA` 2, `AHLI PENDUKUNG` 1, `CI SPONSOR` 1, `CI ADVOCATE` 0 (bobot 0 = tidak dapat poin). `Poin orang = poin tim × bobot peran ÷ total bobot seluruh anggota bertim`; dibulatkan ke bawah, sisa pembulatan diberikan ke `KETUA` (atau bobot terbesar). |
| **BR-605** | **Poin per orang per tahap** (default): `SS` ide 1 / tolak 0 / setuju 0 / gagal 1; `QCC` dan `QCP` ide 1 / tolak 1 / setuju 2 / gagal 2. |
| **BR-606** | **Kuota poin ide**: maksimum **5 ide berpoin per orang per tahun** (0 = tanpa batas); ide ke-6 dst. tetap dinilai & bisa dijalankan tetapi tanpa poin ide. |
| **BR-607** | Poin tahap **IDE** dan **CHARTER** bersifat beku: anggota yang masuk tim belakangan tidak ikut menerima poin charter. |
| **BR-608** | Poin yang sudah tercatat di Buku Poin **tidak berubah** bila Standar Poin diubah; perubahan berlaku untuk perhitungan berikutnya. |
| **BR-609** | **Penukaran hadiah** (portal karyawan: nama + 4 digit NIK): status `DIAJUKAN` → `SIAP DIAMBIL` → selesai; **poin ditahan** saat diajukan dan **dipotong** saat hadiah diserahkan (cek ID card). Pembatalan mengembalikan poin. |
| **BR-610** | Katalog hadiah: `ID HADIAH`, nama, poin, stok, batas per orang per tahun, aktif/nonaktif. Hadiah nonaktif tidak tampil di portal; stok berkurang saat hadiah diserahkan. |
| **BR-611** | Komite dapat menjalankan **Hitung poin tertinggal** (menyusulkan baris `MASUK`/`KOREKSI` untuk selisih target vs Buku Poin) dan **Koreksi manual**. |

### 7.8 Rekap capaian CI & integrasi POJS (`BR-7xx`)
| Kode | Aturan |
|---|---|
| **BR-701** | Rekap capaian CI berisi **satu baris per (`ID KARYAWAN`, `KODE KPI`)** dengan `PERAN`, `DEFINISI PERAN`, `KODE KPI`, `INDIKATOR PENILAIAN`, `DEFINISI`, `METODE PENGUKURAN`, `NILAI`, `BOBOT`, `TARGET PELAKSANAAN`, `UOM`, `SCORE`, `FORMULA SCORE` (format internal 19 kolom — Lampiran B.1). |
| **BR-702** | `PERAN` karyawan ditentukan dari pemetaan peran CI (Lampiran A): pimpinan dengan CI Advocate → `CIS2`; pimpinan memiliki tim ber-KPI → `NON2`; pimpinan tidak memiliki tim → `NON1`/`CIS1`; CI Advocate → `CIA1`. Penetapan berbasis data (Role/Groupings, kepemilikan tim, kepemilikan KPI), bukan teks jabatan. `[D-02]` — ditetapkan otomatis oleh mesin aturan; Administrator dapat **override** per karyawan dengan alasan wajib yang terekam di audit trail. |
| **BR-703** | `NILAI` dihitung SANTAN per `METODE PENGUKURAN` (Lampiran A.2), mis.: rata-rata progres aktual proyek (%); anggota tim mengikuti pelatihan ÷ anggota tim wajib pelatihan × 100%; jumlah pelatihan terlaksana ÷ direncanakan × 100%; rata-rata umpan balik peserta (skala 1–5); jumlah ide diajukan; jumlah kehadiran pelatihan; nilai post-test (%). Bila data tidak tersedia → `NILAI = "-"` dan `SCORE = 0`. |
| **BR-704** | `SCORE` dihitung SANTAN memakai formula per KODE yang **identik** dengan POJS (Lampiran A.1). `NILAI > 1` diperbolehkan (mis. 1,25) dan dibatasi oleh `MIN(…,1)` pada KODE ber-cap. |
| **BR-705** | **`STATUS` dan `TOTAL NILAI` tidak diekspor** ke POJS: `STATUS` = status approval POJS; `TOTAL NILAI` = Σ `SCORE` per karyawan dihitung POJS; `FINAL SCORE = TOTAL NILAI × bobot modul POJS` juga dihitung POJS. |
| **BR-706** | Batas waktu capaian: **s.d. bulan November** tahun berjalan untuk indikator proyek & pelatihan (sesuai definisi indikator `CIS1-*`, `CIS2-*`, `CIA1-*`). |
| **BR-707** | **File ekspor SANTAN → POJS = 16 kolom** dengan judul & urutan persis: `No; ID KARYAWAN; NAMA; UNIT USAHA; DIVISI; DEPARTEMEN; PERAN; DEFINISI PERAN; KODE; INDIKATOR PENILAIAN; DEFINISI; NILAI; BOBOT; TARGET; SCORE; DATA PENDUKUNG`. |
| **BR-708** | File 16 kolom wajib **lolos parser POJS** (`parseRsupProjectExcelFile`) tanpa perubahan manual: kolom wajib `ID KARYAWAN`, `NAMA`, `UNIT USAHA`; angka boleh `0.2`, `0,2`, `20%`; `ID KARYAWAN` duplikat dengan **nama sama** = multi-baris indikator (sah), dengan **nama berbeda** = error. |
| **BR-709** | `NAMA`, `DIVISI`, `DEPARTEMEN` pada file ekspor harus berasal dari **master karyawan** (rujukan utama), sehingga normalisasi POJS tidak mengubah data. |
| **BR-710** | `DATA PENDUKUNG` diisi rangkuman proyek CI karyawan (ID proyek, judul, kategori, fase/progres, saving terverifikasi bila ada). Format usulan: `• <Judul> [<KATEGORI> - <FASE> (<progres>%)]; …`. `[D-03]` — format **dikunci** sesuai Lampiran B.3, butir dipisah `; `. |
| **BR-711** | `[FASE-DEMO]` Ekspor dilakukan manual: Administrator/Komite mengunduh file 16 kolom lalu mengunggahnya ke `/monitoring/project` (tab **RSUP Group**) pada status **`Draft`**; POJS me-replace data dengan popup konfirmasi (perilaku existing). |
| **BR-712** | `[FASE-GO-LIVE]` Pengiriman otomatis ke POJS: **batch per `UNIT USAHA`**, **idempoten** dengan kunci (`ID KARYAWAN`, `UNIT USAHA`, tahun siklus), hanya data final yang dikirim, kirim ulang terkontrol (versi/checksum) tanpa menduplikasi baris; POJS membentuk antrean **Verifikator (Komite/PIC CI Unit) → Approver 1 → Approver 2**. |
| **BR-713** | `[FASE-GO-LIVE]` Hasil verifikasi POJS (`Revisi`/`Ditolak`) dicatat SANTAN sebagai status kirim; perbaikan dilakukan di SANTAN lalu dikirim ulang (bukan edit langsung di POJS). |

### 7.9 Jadwal, pengingat, audit, keamanan, Zero-Data-Loss (`BR-8xx`)
| Kode | Aturan |
|---|---|
| **BR-801** | **Pengingat/SLA** (default, dapat diubah): ide belum dinilai **> 7 hari**; proyek di antrean **> 30 hari**; laporan hasil belum dikirim **> 7 hari** sejak nilai akhir; verifikasi menunggu **0 hari** (langsung muncul). |
| **BR-802** | Blok **"Perlu tindakan"** menampilkan: presentasi charter perlu dijadwalkan, penilaian akhir perlu dijadwalkan, proyek di antrean, laporan belum dikirim, verifikasi menunggu. |
| **BR-803** | **Audit trail** minimal: siapa, kapan, modul, entitas (IDEA CODE), aksi, nilai sebelum → sesudah, alasan/catatan — untuk penilaian, status, tim, charter, persetujuan, nilai akhir, laporan/saving, poin, hadiah, master karyawan, master KPI, ekspor/kirim POJS. |
| **BR-804** | **Zero-Data-Loss**: pembaruan wajib *backward-compatible*; dilarang reset/penghapusan data user, transaksi, lampiran, dan riwayat nilai. Aksi *Clear/Replace* hanya oleh Administrator dengan **konfirmasi dua tahap**. |
| **BR-805** | **Tanpa hardcode** pada lingkungan produksi: tidak ada data dummy/nilai statis sebagai sumber utama; seluruh data berasal dari database/Storage. |
| **BR-806** | Tanggal & waktu ditampilkan **`DD/MM/YYYY`** (waktu `DD/MM/YYYY HH:mm`), zona waktu Asia/Jakarta. |
| **BR-807** | Antarmuka mendukung **Bahasa Indonesia dan English** (mengikuti pola PA). |
| **BR-808** | Lampiran/bukti disimpan di **Supabase Storage**, batas ukuran per berkas default **5 MB** untuk dokumentasi masalah, dengan validasi tipe berkas. |
| **BR-809** | Sesi & hak akses diverifikasi **di server**; payload klien tidak dipercaya untuk menentukan peran/kewenangan. |

---

## 8. Kebutuhan Fungsional Tingkat Bisnis

| # | Modul | Kebutuhan bisnis utama | Fase | Rujukan |
|---|---|---|---|---|
| F-01 | **Master Karyawan** | Upload Excel master karyawan PA (18 kolom + `Unit Usaha`), template & validasi, laporan baris gagal, daftar karyawan (cari/normalisasi), penelusuran perubahan | `[FASE-DEMO]` | BO-05, BR-201…BR-208 |
| F-02 | **Master KPI CI** | Kelola 16 KODE KPI: PERAN, DEFINISI PERAN, KODE, INDIKATOR, DEFINISI, BOBOT, TARGET DEFAULT, SATUAN, METODE PENGUKURAN, ATURAN, FORMULA; riwayat perubahan | `[KEDUA-FASE]` | BO-01, BR-209 |
| F-03 | **Pelatihan CI** | Catat pelatihan (judul, tanggal, peserta, `NAMA TRAINER`), kehadiran, nilai post-test, umpan balik peserta (skala 1–5) — sumber `NILAI` beberapa KODE | `[KEDUA-FASE]` | BO-06, BR-703 |
| F-04 | **Form Ideation** | Wizard 4 langkah, `Cek NIK` (auto-isi identitas), draft, hapus draft, unggah dokumentasi (maks 5 MB), target QCDSMPEI, "Cek status ide saya" publik | `[KEDUA-FASE]` | BO-01, BR-301…BR-303 |
| F-05 | **Penilaian Ideation** | Daftar ide dengan filter departemen/tahun/bulan, pencarian, status `Belum dinilai`/`Sudah dinilai`; penilaian gate + skor 1–5, rekomendasi otomatis, kategori proyek | `[KEDUA-FASE]` | BO-02, BR-304…BR-309 |
| F-06 | **Implementasi (Kanban)** | Papan 6 kolom, kartu (kategori, umur antrean, status charter/tim), aksi `Jalankan`, `Tunda`, `Tutup`, `Tim`, `Riwayat`, `Jadwalkan penilaian`; aging 3/6 bulan; Lesson Learned | `[KEDUA-FASE]` | BR-311…BR-319 |
| F-07 | **Tim Proyek** | Tetapkan `CI Sponsor`, `CI Advocate`, `Ketua`, `Anggota`, `Ahli Pendukung` dari master karyawan; validasi kelengkapan & ukuran tim per kategori | `[KEDUA-FASE]` | BR-316 |
| F-08 | **Project Charter** | Form charter (wajib/opsional), simpan draf, riwayat; penilaian charter 5 pilar oleh panelis; keputusan presentasi (ke-1, ke-2, …) | `[KEDUA-FASE]` | BR-401…BR-405 |
| F-09 | **Jadwal & Sesi Panelis** | Jadwalkan presentasi charter & penilaian akhir (tanggal, jam, lokasi, panelis), token/QR, pembukaan/penutupan sesi, verifikasi panelis (nama + 4 digit NIK), tanda tangan | `[KEDUA-FASE]` | BR-407, BR-409 |
| F-10 | **Penilaian Akhir** | Kriteria SS 9 item / QCC-QCP 11 item (DMAIC), skor panelis, nilai akhir konsensus, status poin tim, Berita Acara | `[KEDUA-FASE]` | BR-406, BR-408, BR-410 |
| F-11 | **Hasil & Saving** | Form laporan hasil (realisasi target QCDSMPEI, komponen saving, biaya, manfaat, SOP/WI, link), kirim → verifikasi/koreksi, kunci setelah terverifikasi, papan status `STANDARISASI & LAPORAN / MENUNGGU VERIFIKASI / PERLU KOREKSI / TUNTAS` | `[KEDUA-FASE]` | BR-501…BR-507 |
| F-12 | **Poin & Hadiah** | Standar poin (tim, bobot peran, poin per tahap, kuota ide), Buku Poin append-only, saldo & buku besar per karyawan, katalog hadiah, permintaan penukaran (ajukan/proses/batal), koreksi manual, hitung poin tertinggal | `[KEDUA-FASE]` | BR-601…BR-611 |
| F-13 | **Dashboard & Leaderboard** | Kartu metrik (ide diajukan, ide direkomendasikan, proyek berjalan, proyek selesai, rasio partisipasi), saving terverifikasi vs target, partisipasi per departemen, ide masuk & dinilai per bulan, kontribusi departemen, leaderboard, lead time | `[KEDUA-FASE]` | BO-06 |
| F-14 | **Dokumen & Template** | Daftar dokumen berkategori (Materi/Template/Panduan/Referensi Project) dengan hak lihat per peran, unduh/buka | `[KEDUA-FASE]` | — |
| F-15 | **Pengaturan & Pengingat** | Kriteria charter & kriteria akhir (bobot + panduan skor), pengingat/SLA, master departemen, akses & peran, parameter sistem | `[KEDUA-FASE]` | BR-801, BR-802 |
| F-16 | **Rekap & Ekspor POJS** | Hitung rekap per karyawan per KODE (NILAI, BOBOT, TARGET, SCORE), pratinjau, **ekspor Excel 16 kolom** siap unggah, log ekspor | `[FASE-DEMO]` | BO-03, BR-701…BR-711 |
| F-17 | **Kirim ke POJS** | Pengiriman otomatis per Unit Usaha (idempoten, batch, retry), status kirim (Draft/Terkirim/Direvisi/Ditolak), kirim ulang | `[FASE-GO-LIVE]` | BO-04, BR-712, BR-713 |
| F-18 | **Audit Trail** | Jejak seluruh aksi penting (siapa/kapan/apa/sebelum-sesudah), filter, ekspor | `[KEDUA-FASE]` | BO-02, BR-803 |
| F-19 | **Notifikasi** | Pemberitahuan "perlu tindakan" di aplikasi (penjadwalan presentasi/penilaian, laporan tertunda, verifikasi menunggu) | `[KEDUA-FASE]` | BR-802 |

---

## 9. Kebutuhan Integrasi

### 9.1 Integrasi dengan master karyawan One Performance System
| Aspek | Ketentuan |
|---|---|
| Arah | PA → SANTAN (searah) |
| Fase Demo | **Upload Excel** master karyawan PA di SANTAN (F-01). Format: 18 kolom baku PA + `Unit Usaha` (Lampiran E) |
| Fase Go-Live | Sinkronisasi otomatis/terjadwal dari PA (atau upload berkala) dengan kunci `ID Karyawan` |
| Aturan | Upsert berbasis `ID Karyawan`; tidak menghapus transaksi; hanya karyawan aktif dihitung (BR-207) |

### 9.2 Integrasi dengan Project Outside Job Scope (RSUP Group) — `[EKSISTING-POJS]`
| Aspek | Ketentuan POJS yang harus dipatuhi |
|---|---|
| Halaman | `/monitoring/project` (tab **RSUP Group**, varian `rsup_group`) |
| Kolom template POJS | 17 kolom: `No, ID KARYAWAN, NAMA, UNIT USAHA, DIVISI, DEPARTEMEN, PERAN, DEFINISI PERAN, KODE, INDIKATOR PENILAIAN, DEFINISI, NILAI, BOBOT, TARGET, SCORE, FINAL SCORE, DATA PENDUKUNG` |
| Kolom dikirim SANTAN | **16 kolom** (tanpa `FINAL SCORE`) — lihat Lampiran B.2 |
| Kolom wajib parser | `ID KARYAWAN`, `NAMA`, `UNIT USAHA` |
| Penyimpanan PA | `pa_rsup_project_rows_v1` (baris), `pa_rsup_project_status_v1` (status), `pa_rsup_project_meta_v1` (meta unggah) |
| Validasi POJS | `ID KARYAWAN` duplikat + nama sama → multi-baris indikator (sah); duplikat + nama beda → error; normalisasi `NAMA/DIVISI/DEPARTEMEN` ke master sistem; angka boleh `%`/koma desimal |
| Alur approval POJS | `Draft → Submitted → Verifikator (Komite, PIC CI Unit Usaha — isProjectVerifier) → Approver 1 → Approver 2 → Approved`, dengan `Revisi` wajib catatan |
| Batch | Penerbitan per **Unit Usaha** (`pa_commit_rsup_project_unit`); `Konfirmasi Data` hanya saat status `Draft` |
| Skor | `SCORE` per KODE sesuai formula Lampiran A.1; `TOTAL NILAI = Σ SCORE`; `FINAL SCORE = TOTAL NILAI × bobot modul POJS` (scoring setting unit) |

### 9.3 Kontrak ekspor SANTAN → POJS (16 kolom)
```
No;ID KARYAWAN;NAMA;UNIT USAHA;DIVISI;DEPARTEMEN;PERAN;DEFINISI PERAN;KODE;INDIKATOR PENILAIAN;DEFINISI;NILAI;BOBOT;TARGET;SCORE;DATA PENDUKUNG
```
- Pemisah kolom pada berkas Excel adalah **kolom** (bukan teks `;`); urutan & nama header persis seperti di atas (huruf besar).
- `NILAI`, `BOBOT`, `TARGET`, `SCORE` berupa angka (fraksi atau persen sesuai `UOM` sumber); `NILAI = "-"` bila tidak ada data → `SCORE = 0`.
- Satu karyawan dapat memiliki beberapa baris (satu baris per KODE KPI).

### 9.4 Mode pengiriman
| Mode | Fase | Mekanisme |
|---|---|---|
| **Manual (bridge)** | `[FASE-DEMO]` | SANTAN menghasilkan file Excel 16 kolom; Administrator mengunggah ke POJS (`Download / Upload` → Upload, status `Draft`), lalu `Konfirmasi Data` |
| **Otomatis** | `[FASE-GO-LIVE]` | SANTAN memanggil API PA dengan **token layanan** (service-to-service), payload baris per Unit Usaha + tahun siklus + versi/checksum; PA memvalidasi & menyimpan; SANTAN menyimpan status kirim |
| **Fallback** | Semua fase | Mode unggah manual Excel POJS tetap tersedia (tidak dihapus) |

### 9.5 Ketentuan integrasi otomatis `[FASE-GO-LIVE]`
1. **Idempotensi**: kunci (`ID KARYAWAN`, `UNIT USAHA`, tahun siklus, versi data). Kirim ulang dengan versi sama tidak menambah baris.
2. **Batch per Unit Usaha**: pengiriman dan persetujuan mengikuti mekanisme POJS yang sudah ada.
3. **Status kirim di SANTAN**: `Belum dikirim`, `Terkirim`, `Diverifikasi`, `Revisi`, `Ditolak` — beserta waktu, aktor, catatan.
4. **Penanganan gagal**: retry dengan backoff; log error; data tidak hilang.
5. **Audit**: setiap pengiriman tercatat (BR-803).
6. **Keamanan**: token layanan disimpan di environment variable; tidak ada akses langsung lintas database antar aplikasi.

---

## 10. Kebutuhan Non-Fungsional

| Kode | Kebutuhan |
|---|---|
| **NFR-01 Kinerja** | Halaman daftar (ide, implementasi, poin) tampil < 3 detik untuk ≥ 10.000 karyawan dan ≥ 5.000 ide; rekap tahunan dihitung < 30 detik |
| **NFR-02 Skalabilitas** | Mendukung multi-unit tanpa duplikasi kode |
| **NFR-03 Keamanan** | RBAC di server; sesi bertanda tangan; tidak menyimpan kredensial di klien; validasi input ketat; unggahan dibatasi tipe & ukuran |
| **NFR-04 Auditability** | Semua perubahan penting tercatat (BR-803); log tidak dapat diubah pengguna |
| **NFR-05 Keandalan** | Operasi multi-tabel (nilai akhir, laporan, poin) memakai transaksi database; tidak ada status setengah jadi |
| **NFR-06 Ketersediaan** | Target ketersediaan jam kerja 99%; data ter-backup harian |
| **NFR-07 Kompatibilitas** | Browser modern (Chrome/Edge/Firefox); tata letak responsif hingga tablet |
| **NFR-08 Lokalisasi** | Bahasa Indonesia & English; tanggal `DD/MM/YYYY`; angka format Indonesia (koma desimal) diterima pada input |
| **NFR-09 Maintainability** | Aturan bisnis (ambang, bobot, kriteria, standar poin) disimpan sebagai data konfigurasi, bukan konstanta kode, bila memungkinkan |
| **NFR-10 Kepatuhan** | Tidak ada data dummy di produksi; data pribadi (NIK, email, no Telegram) hanya untuk keperluan aplikasi |

---

## 11. Asumsi & Keputusan (`D-xx`)

> **Dikunci 31 Desember 2026.** Seluruh pertanyaan terbuka v1.0 dijawab oleh pemilik proses; kode `D-xx` menjadi acuan yang berlaku dan dirujuk oleh PRD/FRD. Rumusan asumsi v1.0 dipertahankan sebagai jejak perubahan.

| Kode | Asumsi v1.0 | Keputusan (31 Des 2026) | Rujukan |
|---|---|---|---|
| **D-01** | Sumber `UNIT USAHA` pada master karyawan (format import PA 18 kolom tidak memuat unit) | Kolom **`Unit Usaha` wajib** pada template upload (kolom ke-19, Lampiran E). Baris tanpa `Unit Usaha` **ditolak** dan dilaporkan nomor barisnya (pola BR-204). Pemetaan dari master unit (F-15) hanya berfungsi sebagai **saran isi** yang wajib dikonfirmasi Administrator sebelum disimpan. | BR-202, BR-203, BR-709, Lampiran E |
| **D-02** | Penetapan `PERAN` CI (`CIS2`/`CIS1`/`CIA1`/`NON1`/`NON2`) berbasis Role+Groupings, kepemilikan tim, kepemilikan KPI | Ditetapkan **otomatis oleh mesin aturan** dari (a) penugasan CI Advocate, (b) kepemilikan tim proyek, (c) kepemilikan KPI/pelatihan, (d) `Role`+`Groupings` master karyawan. Administrator dapat **override** per karyawan dengan alasan wajib; setiap override tercatat di audit trail (BR-803) dan tidak tertimpa oleh perhitungan otomatis berikutnya selama masih berlaku. | BR-102, BR-702, BR-703 |
| **D-03** | Format isi `DATA PENDUKUNG` | Format **dikunci** sesuai Lampiran B.3: `• <Judul> [<KATEGORI> - <FASE> (<progres>%)]`, antar-butir dipisah `; `. Bila ada saving terverifikasi, ditambahkan `(saving terverifikasi Rp<nilai>)` di dalam butir yang sama. | BR-710, Lampiran B.3 |
| **D-04** | Keluarga `CIS1` (`CIS1-1`, `CIS1-2`) belum ada di peta formula POJS (14 KODE) | Keduanya memakai **default POJS** `MIN(NILAI/TARGET,1)*BOBOT` (**ber-cap**); SANTAN memakai formula itu untuk menghitung `SCORE`. Usulan pendaftaran eksplisit ke `RSUP_PROJECT_FORMULA_MAP` POJS **di luar lingkup SANTAN** dan disampaikan terpisah kepada pemilik PA. | BR-704, Lampiran A.1 |
| **D-05** | Anomali penulisan formula `NON1-2`; `CIS2-4` & `CIA1-2` tanpa cap | `NON1-2` = `MIN((NILAI/100)/TARGET, 1) * BOBOT` (tervalidasi data: 85 → 0,5; 75 → 0,4688; 65 → 0,4063). `CIS2-4` dan `CIA1-2` **tanpa cap** sehingga `SCORE` dapat melebihi `BOBOT` bila `NILAI` > `TARGET`. Ditulis eksplisit di FRD dan diuji pada UAT-18/UAT-19. | BR-704, UAT-18, UAT-19, Lampiran A.1 |
| **D-06** | Ambang `STATUS` internal rekap ("NILAI LEBIH/KURANG DARI 70%") = banding `TOTAL NILAI ≥ 0,7` | `NILAI LEBIH DARI 70%` bila `TOTAL NILAI ≥ 0,7`; selain itu `NILAI KURANG DARI 70%`. **Hanya tampilan internal**, tidak pernah diekspor (BR-705). | BR-701, BR-705, Lampiran B.1 |
| **D-07** | Migrasi data E-SANTAN (ide, penilaian, tim, charter, laporan, poin, hadiah) ke Supabase | **Fase Demo mulai bersih** (hanya data uji/demo, tanpa data E-SANTAN). Migrasi dikerjakan pada **Tahap 2 — Go-Live** dengan skrip transformasi + uji banding (jumlah baris per sheet, ide per departemen, poin per karyawan, total saving terverifikasi) dan arsip berkas sumber di Storage. | BRD §13, BO-07, BR-804 |
| **D-08** | Autentikasi Fase Demo: login internal sederhana sebelum OTP Telegram/Email PA tersedia | Login internal: **`ID Karyawan` + 4 digit terakhir NIK**. Sesi ditandatangani server (cookie HttpOnly); peran & cakupan dihitung di server dari master karyawan (`Role`+`Groupings`) + tabel peran aplikasi — tidak pernah dari payload klien (BR-809). Go-Live mengganti login ini dengan OTP Telegram/Email PA. | BR-101, BR-106, BR-809 |
| **D-09** | Periode siklus tahunan, cutoff November | Siklus capaian = **1 Januari – 30 November** tahun berjalan. Transaksi 1–31 Desember tetap tercatat (tidak hilang) tetapi **di luar capaian siklus** berjalan dan masuk perhitungan siklus berikutnya. | BR-706, BO-08 |

---

## 12. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Konfigurasi per unit berbeda (E-SANTAN: kolom form Industri `E/W/Y` vs Perkebunan `F/Y/AA`) | Data tidak konsisten antar unit | Konfigurasi per unit disimpan sebagai data (bukan konstanta kode); validasi saat upload |
| Dua sumber master karyawan (E-SANTAN vs HR `UPDATE TK`) | Nama/dept tidak cocok | Satu sumber resmi = master karyawan PA; normalisasi mengikuti master (BR-206) |
| Data lama tidak lengkap (sel kosong/`-`) | `NILAI` tidak bisa dihitung | Aturan `NILAI = "-"` → `SCORE = 0`; laporan baris tidak lengkap |
| Perubahan format POJS (`rsup_group` vs `standard`) | Ekspor tidak cocok | SANTAN hanya menyuplai varian `rsup_group`; kontrak 16 kolom dikunci di satu modul |
| Kirim ulang menyebabkan duplikasi baris | Nilai ganda di POJS | Idempotensi kunci + checksum versi + mode replace POJS |
| Perubahan Standar Poin setelah data berjalan | Poin berubah retroaktif | Buku Poin append-only; perubahan hanya berlaku ke depan (BR-608) |
| Kehilangan data saat migrasi | Kerugian besar | Migrasi bertahap + uji banding jumlah baris & nilai + arsip berkas sumber (Zero-Data-Loss) |
| Performa data besar (5.889–9.629 karyawan) | Halaman lambat | Query terindeks, paginasi server-side, cache hanya untuk data referensi |

---

## 13. Rencana Rilis & Migrasi

| Tahap | Lingkup | Keluaran |
|---|---|---|
| **Tahap 0** | Dokumen: BRD (ini) → PRD → FRD | Spesifikasi siap |
| **Tahap 1 — Fase Demo** | SANTAN mandiri (repo + Supabase + Vercel sendiri): modul F-01…F-16, F-18, F-19; data uji/demo; **tanpa integrasi**; ekspor Excel 16 kolom siap unggah POJS | Demo fungsional + file ekspor lolos parser POJS |
| **Tahap 2 — Go-Live** | Kirim otomatis ke POJS (F-17); sinkronisasi master karyawan PA; migrasi data E-SANTAN; autentikasi terverifikasi; audit lengkap | SANTAN produksi + POJS menerima data tanpa upload manual |
| **Tahap 3 — Stabilisasi** | Pemantauan, perbaikan, pelatihan pengguna | Operasional normal |

**Rencana migrasi data E-SANTAN → SANTAN (Tahap 2):**
1. Ekspor seluruh sheet: `IDEATION IND (FORM)`, `DATA PENILAIAN`, `MASTER KARYAWAN`, `STATUS IMPLEMENTASI`, `RIWAYAT STATUS`, `TIM PROYEK`, `PROJECT CHARTER`, `PERSETUJUAN`, `KRITERIA CHARTER`, `PENILAIAN CHARTER`, `SESI PENILAIAN`, `NILAI PANELIS`, `TTD PANELIS`, `KRITERIA AKHIR SS`, `KRITERIA AKHIR QCC-QCP`, `PENILAIAN AKHIR`, `LAPORAN HASIL`, `SAVING KOMPONEN`, `REALISASI TARGET`, `LEAD TIME`, `LESSON LEARNED`, `STANDAR POIN`, `BUKU POIN`, `KATALOG HADIAH`, `PENUKARAN HADIAH`, `PENGINGAT`, `DOKUMEN`, `AKSES WEB`.
2. Transformasi ke tabel Supabase SANTAN (skema ditetapkan di FRD) dengan mempertahankan **IDEA CODE** dan **NIK** sebagai kunci.
3. Uji banding: jumlah baris per sheet, jumlah ide per departemen, total poin per karyawan, total saving terverifikasi.
4. Arsipkan berkas sumber di Storage sebagai bukti audit; aplikasi E-SANTAN dibekukan (read-only) paling sedikit 1 siklus.

---

## 14. Kriteria Penerimaan Bisnis (UAT)

| Kode | Skenario | Ekspektasi |
|---|---|---|
| **UAT-01** | Unggah master karyawan format PA (dengan `Unit Usaha`) | Semua baris valid masuk; duplikat `ID Karyawan` ditolak dengan nomor baris; tanggal `DD/MM/YYYY` |
| **UAT-02** | Isi Form Ideation 4 langkah dengan `Cek NIK` | Identitas terisi otomatis; draft tersimpan; dokumentasi 5 MB diterima; > 5 MB ditolak |
| **UAT-03** | Nilai ide: satu kriteria gugur `Ya` | Status `GUGUR - TIDAK LANJUT SKORING`, rekomendasi `TIDAK DIREKOMENDASIKAN`, tidak masuk antrean |
| **UAT-04** | Nilai ide lolos gate dengan skor 5/5/5 | `NILAI = 100`; rekomendasi `DIREKOMENDASIKAN`; kategori wajib |
| **UAT-05** | Nilai ide dengan skor kombinasi batas (79,9 / 65 / 64,9) | Rekomendasi sesuai ambang 80/65; kategori wajib ≥ 65 |
| **UAT-06** | Jalankan ide QCC tanpa persetujuan panelis / tanpa tim lengkap | Ditolak dengan pesan sesuai (BR-315/BR-316) |
| **UAT-07** | Tutup proyek yang sudah dijalankan tanpa Lesson Learned | Ditolak sampai Lesson Learned lengkap |
| **UAT-08** | Hitung skor charter 5 pilar | Total sesuai rumus; status sesuai ambang 85/70/50 |
| **UAT-09** | Penilaian akhir SS dan QCC-QCP | Nilai total 0–100; poin tim sesuai ambang 84,9/70 |
| **UAT-10** | Kirim laporan hasil tanpa SOP/WI atau realisasi target | Ditolak dengan daftar kekurangan; setelah lengkap status `DIKIRIM` |
| **UAT-11** | Verifikasi saving `KOREKSI` tanpa catatan | Ditolak; catatan wajib |
| **UAT-12** | Verifikasi `TERVERIFIKASI` dengan komponen HARD & SOFT | Jenis saving `CAMPURAN`; `Net Terverifikasi` = Σ terverifikasi − biaya |
| **UAT-13** | Poin: ide ke-6 dalam satu tahun | Tidak mendapat poin ide; ide ke-1…5 mendapat poin |
| **UAT-14** | Bagi poin tim (`KETUA` 3, `ANGGOTA` 2, `AHLI` 1, `ADVOCATE` 0) | Poin dibulatkan ke bawah; sisa ke Ketua; `CI ADVOCATE` 0 |
| **UAT-15** | Tukar hadiah lalu batalkan | Poin ditahan saat diajukan; kembali penuh saat dibatalkan; terpotong saat diserahkan |
| **UAT-16** | **Ekspor 16 kolom** lalu unggah ke POJS (`/monitoring/project`, tab RSUP Group, status Draft) | Berhasil tanpa perbaikan manual; `FINAL SCORE` dihitung POJS; `TOTAL NILAI` = Σ SCORE |
| **UAT-17** | Ekspor dengan `NILAI = "-"` | `SCORE = 0`; baris tetap diekspor |
| **UAT-18** | Ekspor dengan `NILAI > 1` pada KODE `NON2-2` (mis. 1,25) | `SCORE = MIN(1,25/0,5,1) × 0,3 = 0,3` (ter-cap) |
| **UAT-19** | Ekspor dengan `NILAI` post-test 85 (`NON1-2`) | `SCORE = 0,5` sesuai formula `MIN((NILAI/100)/TARGET,1)*BOBOT` |
| **UAT-20** | Kirim ulang data POJS dengan versi sama `[FASE-GO-LIVE]` | Tidak ada baris ganda; status kirim tetap satu |
| **UAT-21** | Audit trail: ubah penilaian ide | Tercatat pelaku, waktu, nilai sebelum → sesudah |

---

## 15. Glosarium

| Istilah | Arti |
|---|---|
| **CI** | Continuous Improvement (perbaikan berkelanjutan) |
| **SS** | Small Idea Kaizen — kategori proyek perbaikan skala kecil |
| **QCC** | Small Group Activity / Quality Control Circle — kategori proyek kelompok |
| **QCP** | Cross Functional Kaizen Team — kategori proyek lintas fungsi |
| **DMAIC** | Define, Measure, Analyze, Improve, Control — kerangka proyek QCC/QCP |
| **QCDSMPEI** | Quality, Cost, Delivery, Safety, Morale, Productivity, Environment, Image |
| **Gate / Kriteria gugur** | 4 kriteria penentu ide gugur sebelum skoring |
| **Charter** | Dokumen rencana proyek (business case, sasaran, scope, milestone) — wajib QCC/QCP |
| **Saving HARD / SOFT** | Penghematan finansial langsung (kas) / tidak langsung (efisiensi waktu, tenaga) |
| **Buku Poin** | Catatan mutasi poin (append-only) |
| **IDEA CODE** | Kode ide unik `ID-<tahun>-<dept>-<urut>` |
| **PERAN (CI)** | Peran CI karyawan: `CIS2`, `CIS1`, `CIA1`, `NON1`, `NON2` |
| **KODE KPI** | Kode indikator capaian CI (16 kode; Lampiran A) |
| **NILAI** | Angka capaian aktual per indikator (menurut METODE PENGUKURAN) |
| **BOBOT** | Bobot indikator dalam satu PERAN (total 1,00 per PERAN) |
| **TARGET** | Angka target indikator (TARGET PELAKSANAAN/DEFAULT) |
| **SCORE** | `formula KODE (NILAI, TARGET, BOBOT)` — dihitung SANTAN untuk dikirim ke POJS |
| **TOTAL NILAI** | Σ SCORE per karyawan — dihitung POJS |
| **FINAL SCORE** | TOTAL NILAI × bobot modul POJS — dihitung POJS |
| **POJS** | Project Outside Job Scope — modul di One Performance System |
| **Verifikator POJS** | Komite/PIC CI Unit Usaha (flag `isProjectVerifier`) |

---

## 16. Lampiran

### Lampiran A.1 — 16 KODE KPI CI dan formula `SCORE`

| PERAN | DEFINISI PERAN | KODE KPI | INDIKATOR PENILAIAN | BOBOT | TARGET DEFAULT | SATUAN | FORMULA SCORE | Cap |
|---|---|---|---|---|---|---|---|---|
| `CIA1` | CI ADVOCATE | `CIA1-1` | Pelaksanaan dan kontribusi proyek CI | 0,40 | 0,2 | % | `MIN(NILAI/TARGET,1)*BOBOT` | Ya |
| `CIA1` | CI ADVOCATE | `CIA1-2` | Pelaksanaan pelatihan CI | 0,40 | 1 | % | `NILAI/TARGET*BOBOT` | **Tidak** |
| `CIA1` | CI ADVOCATE | `CIA1-3` | Umpan balik pelatihan | 0,20 | 4,25 | Skala 1–5 | `MIN(NILAI/TARGET,1)*BOBOT` | Ya |
| `CIS2` | PIMPINAN MEMILIKI CI ADVOCATE | `CIS2-1` | Pelaksanaan dan kontribusi proyek CI | 0,40 | 0,2 | % | `MIN(NILAI/TARGET,1)*BOBOT` | Ya |
| `CIS2` | PIMPINAN MEMILIKI CI ADVOCATE | `CIS2-2` | Dukungan pelatihan | 0,25 | 0,5 | % | `MIN(NILAI/TARGET,1)*BOBOT` | Ya |
| `CIS2` | PIMPINAN MEMILIKI CI ADVOCATE | `CIS2-3` | Dukungan pengumpulan ide | 0,25 | 0,5 | % | `MIN(NILAI/TARGET,1)*BOBOT` | Ya |
| `CIS2` | PIMPINAN MEMILIKI CI ADVOCATE | `CIS2-4` | Kehadiran saat sesi Workshop bersama JVR | 0,10 | 1 | % | `NILAI/TARGET*BOBOT` | **Tidak** |
| `CIS1` | CI SPONSOR TIDAK MEMILIKI TIM | `CIS1-1` | Kehadiran saat sesi Workshop bersama JVR | 0,70 | 1 | % | *(default POJS)* `MIN(NILAI/TARGET,1)*BOBOT` | Ya |
| `CIS1` | CI SPONSOR TIDAK MEMILIKI TIM | `CIS1-2` | Pelaksanaan dan kontribusi proyek CI | 0,30 | 0,2 | % | *(default POJS)* `MIN(NILAI/TARGET,1)*BOBOT` | Ya |
| `NON2` | PIMPINAN YANG MEMILIKI TIM DENGAN KPI | `NON2-1` | Dukungan pelatihan | 0,30 | 0,5 | % | `MIN(NILAI/TARGET,1)*BOBOT` | Ya |
| `NON2` | PIMPINAN YANG MEMILIKI TIM DENGAN KPI | `NON2-2` | Dukungan pengumpulan ide | 0,30 | 0,5 | % | `MIN(NILAI/TARGET,1)*BOBOT` | Ya |
| `NON2` | PIMPINAN YANG MEMILIKI TIM DENGAN KPI | `NON2-3` | Pengumpulan ide | 0,20 | 1 | Ide | `MIN(NILAI/TARGET,1)*BOBOT` | Ya |
| `NON2` | PIMPINAN YANG MEMILIKI TIM DENGAN KPI | `NON2-4` | Kehadiran pelatihan | 0,20 | 1 | Kali Kehadiran | `MIN(NILAI/TARGET,1)*BOBOT` | Ya |
| `NON1` | PIMPINAN YANG TIDAK MEMILIKI TIM DENGAN KPI | `NON1-1` | Kehadiran pelatihan | 0,20 | 1 | Kali Kehadiran | `MIN(NILAI/TARGET,1)*BOBOT` | Ya |
| `NON1` | PIMPINAN YANG TIDAK MEMILIKI TIM DENGAN KPI | `NON1-2` | Nilai post-test | 0,50 | 0,8 | % | `MIN((NILAI/100)/TARGET,1)*BOBOT` | Ya |
| `NON1` | PIMPINAN YANG TIDAK MEMILIKI TIM DENGAN KPI | `NON1-3` | Pengumpulan ide | 0,30 | 1 | Ide | `MIN(NILAI/TARGET,1)*BOBOT` | Ya |

**Catatan penting:**
1. Jumlah `BOBOT` per PERAN = **1,00** (`CIA1` 0,40+0,40+0,20; `CIS2` 0,40+0,25+0,25+0,10; `CIS1` 0,70+0,30; `NON2` 0,30+0,30+0,20+0,20; `NON1` 0,20+0,50+0,30) → `TOTAL NILAI` berskala 0–1.
2. Formula `CIS1-1` dan `CIS1-2` **belum terdaftar** di peta formula POJS (14 KODE) — POJS memakai nilai default `MIN(NILAI/TARGET,1)*BOBOT`. Perlu konfirmasi (Bagian 11 no. 4).
3. Penulisan `NON1-2` di sumber (`MIN(NILAI/100)/TARGET,1)*BOBOT`) dimaknai `MIN((NILAI/100)/TARGET, 1) * BOBOT` — konsisten dengan data (85 → 0,5; 75 → 0,4688).
4. `CIS2-4` dan `CIA1-2` **tanpa cap** `MIN(…,1)` sehingga `NILAI > TARGET` dapat menghasilkan `SCORE > BOBOT`.

### Lampiran A.2 — METODE PENGUKURAN & ATURAN per KODE KPI (sumber angka `NILAI`)

| KODE | METODE PENGUKURAN (`NILAI`) | ATURAN target tercapai |
|---|---|---|
| `CIA1-1` | Progress aktual proyek (%) | Proyek mencapai target progres yang ditetapkan atau minimal mencapai fase **Define** sebelum bulan November |
| `CIA1-2` | Jumlah pelatihan terlaksana ÷ jumlah pelatihan direncanakan × 100% | Seluruh pelatihan yang direncanakan telah dilaksanakan sesuai jadwal |
| `CIA1-3` | Rata-rata nilai umpan balik peserta (skala 1–5) | Rata-rata umpan balik minimal **4,25** dari skala 5 |
| `CIS2-1` | Rata-rata progres aktual seluruh proyek (%) | Seluruh proyek mencapai target progres atau minimal fase **Define** sebelum November |
| `CIS2-2` | Anggota tim mengikuti pelatihan ÷ anggota tim wajib pelatihan × 100% | Minimal **50%** anggota tim mengikuti pelatihan dan sponsor hadir dalam workshop yang ditentukan |
| `CIS2-3` | Anggota tim mengajukan ide ÷ anggota tim yang telah mengikuti pelatihan × 100% | Minimal **50%** anggota tim yang telah mengikuti pelatihan mengajukan ide perbaikan |
| `CIS2-4` | Jumlah kehadiran workshop | Hadir minimal **1 kali** pada workshop CI bersama JVR |
| `CIS1-1` | Jumlah kehadiran workshop | Hadir minimal **1 kali** pada workshop CI bersama JVR |
| `CIS1-2` | Progress aktual proyek (%) | Proyek mencapai target progres atau minimal fase Define sebelum November |
| `NON2-1` | Anggota tim mengikuti pelatihan ÷ anggota tim wajib pelatihan × 100% | Minimal **50%** anggota tim mengikuti pelatihan dan pimpinan hadir pada sesi pelatihan yang ditentukan |
| `NON2-2` | Anggota tim mengajukan ide ÷ anggota tim yang telah mengikuti pelatihan × 100% | Minimal **50%** anggota tim yang telah mengikuti pelatihan mengajukan ide perbaikan |
| `NON2-3` | Jumlah ide yang diajukan (pribadi) | Mengajukan minimal **1** ide perbaikan |
| `NON2-4` | Jumlah kehadiran pelatihan | Mengikuti minimal **1** sesi pelatihan CI |
| `NON1-1` | Jumlah kehadiran pelatihan | Mengikuti minimal **1** sesi pelatihan CI |
| `NON1-2` | Nilai post-test (%) | Nilai post-test minimal **80%** |
| `NON1-3` | Jumlah ide yang diajukan | Mengajukan minimal **1** ide perbaikan |

**Sumber data di SANTAN:** progres proyek (modul Implementasi), kehadiran & jadwal pelatihan (modul Pelatihan), nilai post-test, umpan balik peserta (skala 1–5), jumlah ide (modul Ideation), dan kehadiran workshop.

---

### Lampiran B.1 — Format rekap internal SANTAN (19 kolom)

| Kolom | Nama | Keterangan |
|---|---|---|
| A | `No` | urut |
| B | `NIK` | = `ID Karyawan` |
| C | `NAMA LENGKAP` | dari master |
| D | `DIVISI` | dari master |
| E | `DEPARTEMEN` | dari master |
| F | `PERAN` | `CIS2` / `CIS1` / `CIA1` / `NON1` / `NON2` |
| G | `DEFINISI PERAN` | mis. `PIMPINAN MEMILIKI CI ADVOCATE` |
| H | `STATUS` | banding capaian: `NILAI LEBIH DARI 70%` bila TOTAL NILAI ≥ 0,7, selain itu `NILAI KURANG DARI 70%` — **tidak diekspor** |
| I | `TOTAL NILAI` | Σ SCORE satu karyawan (mis. 0,7 / 0,6688) — **tidak diekspor** |
| J | `KODE KPI` | 16 kode (Lampiran A) |
| K | `INDIKATOR PENILAIAN` | nama indikator |
| L | `DEFINISI` | penjelasan indikator |
| M | `METODE PENGUKURAN` | cara menghitung `NILAI` |
| N | `NILAI` | capaian aktual; `"-"` bila tidak ada data |
| O | `BOBOT` | bobot indikator |
| P | `TARGET PELAKSANAAN` | target indikator |
| Q | `UOM` | satuan (`%`, `Ide`, `Kali Kehadiran`, `Skala 1–5`) |
| R | `SCORE` | hasil formula |
| S | `FORMULA SCORE` | teks formula yang dipakai |

### Lampiran B.2 — Pemetaan rekap internal → ekspor POJS (16 kolom)

| # | Kolom ekspor (16) | Sumber |
|---|---|---|
| 1 | `No` | penomoran ulang 1..n |
| 2 | `ID KARYAWAN` | `NIK` |
| 3 | `NAMA` | `NAMA LENGKAP` (master) |
| 4 | `UNIT USAHA` | dari master karyawan (kolom `Unit Usaha`) |
| 5 | `DIVISI` | `DIVISI` (master) |
| 6 | `DEPARTEMEN` | `DEPARTEMEN` (master) |
| 7 | `PERAN` | `PERAN` |
| 8 | `DEFINISI PERAN` | `DEFINISI PERAN` |
| 9 | `KODE` | `KODE KPI` |
| 10 | `INDIKATOR PENILAIAN` | `INDIKATOR PENILAIAN` |
| 11 | `DEFINISI` | `DEFINISI` |
| 12 | `NILAI` | `NILAI` (angka; `"-"` bila kosong) |
| 13 | `BOBOT` | `BOBOT` |
| 14 | `TARGET` | `TARGET PELAKSANAAN` |
| 15 | `SCORE` | `SCORE` |
| 16 | `DATA PENDUKUNG` | rangkuman proyek CI karyawan (Lampiran B.3) |

**Kolom internal yang tidak diekspor:** `STATUS` (status approval milik POJS), `TOTAL NILAI` (Σ SCORE dihitung POJS), `METODE PENGUKURAN`, `UOM`, `FORMULA SCORE`.
**Kolom POJS yang tidak dikirim SANTAN:** `FINAL SCORE` (dihitung POJS).

### Lampiran B.3 — Format baku isi `DATA PENDUKUNG` `[D-03]`
```
• Pemasangan Flow Switch dan sistem Automatisasi kontrol larutan injeksi Chemical Boiler [QCC - FASE DEFINE (20%)];
• Peningkatan Aktivitas Pembuangan Fly Ash pada ESP [QCC - FASE IMPROVE (70%)]
```

### Lampiran C — Struktur data E-SANTAN (sumber migrasi) `[EKSISTING-SANTAN]`

| Sheet (baris data) | Isi / kolom kunci |
|---|---|
| `IDEATION IND (FORM)` (180) | `Timestamp, NAMA LENGKAP, NIK, DIVISI, DEPARTEMEN, NAMA TRAINER, JUDUL REKOMENDASI PERBAIKAN, SCOPE AREA REKOMENDASI PERBAIKAN, DESKRIPSI KONDISI SAAT INI, DOKUMENTASI MASALAH, DAMPAK MASALAH, PENYEBAB (AKAR MASALAH), USULAN PERBAIKAN, TARGET SETELAH PERBAIKAN (Quality…Image ×8), PERKIRAAN BIAYA (OPSIONAL), Urutan`, `ID Saran` (kolom W), 7 kolom hasil penilaian, `KATEGORI PROJECT` |
| `DATA PENILAIAN` (41) | 28 kolom: IDEA CODE, DIVISI, DEPT, JUDUL, PENGUSUL, 5 kriteria gugur, HASIL TAHAP 1, 3 skor, NILAI AKHIR, STATUS REKOMENDASI, 5 catatan gate, 3 catatan skor, REVIEWER, TANGGAL DINILAI, SHEET PENILAI, KATEGORI PROJECT |
| `MASTER KARYAWAN` (5.889) | `NIK, NAMA, DEPT, JABATAN` |
| `AKSES WEB` (44) | `NAMA REVIEWER, DEPT (pisahkan koma; SEMUA = semua dept), KODE AKSES, EMAIL / NO HP` |
| `STATUS IMPLEMENTASI` (4) | `IDEA CODE, DEPT, JUDUL, STATUS, CATATAN TERAKHIR, SEJAK, TGL MULAI, TGL SELESAI, DIUBAH OLEH, KENDALA` |
| `RIWAYAT STATUS` (17) | `TANGGAL, IDEA CODE, DEPT, DARI, KE, CATATAN, OLEH, KENDALA` |
| `TIM PROYEK` (25) | `IDEA CODE, DEPT IDE, JUDUL, KATEGORI, PERAN, NIK, NAMA, DEPT ANGGOTA, DIUBAH OLEH, TANGGAL, NAMA TIM` |
| `PROJECT CHARTER` (2) | `BUSINESS CASE, PELUANG/MASALAH, GOAL STATEMENT, PROJECT SCOPE, TARGET MULAI, TARGET SELESAI, MILESTONE, LINK PRESENTASI` |
| `PERSETUJUAN` (1.000) | `JENIS, TANGGAL PRESENTASI, PANELIS, KEPUTUSAN (DIJADWALKAN/DISETUJUI/REVISI/DITOLAK), CATATAN, PRESENTASI KE-, TOTAL SKOR, STATUS PENILAIAN` |
| `KRITERIA CHARTER` | 5 pilar (bobot 20/20/15/20/25%) + panduan skor 1–5 |
| `PENILAIAN CHARTER` | Skor per pilar per presentasi |
| `SESI PENILAIAN`, `NILAI PANELIS` (890), `TTD PANELIS` (996) | Sesi bertoken, skor panelis, tanda tangan |
| `KRITERIA AKHIR SS`, `KRITERIA AKHIR QCC-QCP` | Kriteria penilaian akhir (9 item SS; 11 item DMAIC) |
| `PENILAIAN AKHIR` (1.000) | Nilai akhir konsensus, panelis, rincian item, status poin |
| `LAPORAN HASIL` (1.000) | 27 kolom: status laporan, tanpa saving, gross/net klaim, biaya, manfaat, SOP/WI, link, verifikator, gross/net terverifikasi, jenis saving |
| `SAVING KOMPONEN` | `IDEA CODE, NO, KOMPONEN, DASAR PERHITUNGAN, KLAIM, TERVERIFIKASI, JENIS` |
| `REALISASI TARGET` | `ASPEK (QCDSMPEI), TARGET, SEBELUM, SESUDAH, CAPAIAN` |
| `LEAD TIME` (41) | Waktu proses per ide |
| `LESSON LEARNED` (1.000) | Penyebab penutupan, kejadian, pelajaran, rekomendasi, link |
| `STANDAR POIN` (24) | Poin tim per kategori & skor; bobot peran; poin per orang per tahap; batas poin ide |
| `BUKU POIN` (24) | `ID MUTASI, TANGGAL, NIK, NAMA, DEPT, JENIS, SUMBER, KATEGORI, PERAN, POIN, KETERANGAN, DICATAT OLEH, TAHAP` |
| `KATALOG HADIAH` (14) | `ID HADIAH, NAMA HADIAH, POIN, STOK, BATAS PER ORANG/TAHUN, LINK FOTO, KETERANGAN, AKTIF` |
| `PENUKARAN HADIAH` (1.000) | `ID PENUKARAN, TANGGAL AJU, NIK, NAMA, DEPT, ID HADIAH, POIN, STATUS, DIPROSES OLEH, TANGGAL PROSES, CATATAN` |
| `PENGINGAT` (5) | Ambang SLA: ide 7 hari, antrean 30 hari, laporan 7 hari, verifikasi 0 hari |
| `DOKUMEN` (36) | `JUDUL, KATEGORI, UNTUK (SEMUA/KARYAWAN/PIC/KOMITE), LINK, JENIS, KETERANGAN, TAMPIL DI FORM, AKTIF` |
| `SUMMARY IDE DITERIMA` (797) | Sheet bantu (rumus array) penarik identitas ide dari `IDEATION IND (FORM)` |
| `SUMMARY PER IDE & PENILAIAN IDE` | Template lembar penilaian (gate + skor + bobot) |
| `Sheet3`, `DASH *`, `TARGET SAVING` | Master Divisi–Dept; data dashboard Looker Studio |

Berkas `IDEATION FORM RSUP IND (Responses).xlsx` (unit RSUP Industri): `Form Responses 1` **257 respons**, 2 pivot partisipasi, `UPDATE TK` **9.629 baris** (`NO, NAMA, NIK, DEPT, BAG, JABATAN, SUB JABATAN, STATUS TK, TGL MASUK, TGL LAHIR`).

---

### Lampiran D — Referensi One Performance System yang terkait
| Item | Nilai |
|---|---|
| Route POJS | `/monitoring/project`, `/measurement/project-outside` |
| Varian skema | `resolveProjectScheme` → `rsup_group` (RSUP Group) / `standard` (Sambu Group) |
| Key state POJS | `pa_rsup_project_rows_v1`, `pa_rsup_project_status_v1`, `pa_rsup_project_meta_v1`, `pa_rsup_project_active_batch_v1` |
| Tabel alur POJS | `pa_rsup_project_cases`, `pa_rsup_project_events`, `pa_app_notifications` |
| RPC penerbitan | `pa_commit_rsup_project_unit`, `pa_commit_rsup_project_task` |
| Flag verifikator | `isProjectVerifier`, `projectVerifierUnits` |
| Tahap verifikator | `Draft → Submitted → Verifikator → Approver 1 → Approver 2 → Approved` (+ `Revisi`) |
| Formula POJS | `RSUP_PROJECT_FORMULA_MAP` (14 KODE) + default `MIN(NILAI/TARGET,1)*BOBOT` |
| Bobot modul | scoring setting unit (`FINAL SCORE = Σ SCORE × bobot modul`) |

---

### Lampiran E — Template Upload Master Karyawan di SANTAN `[FASE-DEMO]`
Kolom (urutan baku PA + kolom unit):

`No; Reg No; ID Karyawan; Nama; Divisi; Departement; Bagian; Jabatan; Joindate; No Telegram; Corporate Email; Reg No AP1; Reg No AP2; Role; Groupings; Status Karyawan; Keterangan Status Karyawan; Tgl Efektif; Unit Usaha`

| Kolom | Wajib | Keterangan |
|---|---|---|
| `ID Karyawan` | Ya | kunci unik = `NIK` SANTAN = `ID KARYAWAN` POJS |
| `Nama` | Ya | rujukan utama nama |
| `Divisi`, `Departement` | Ya | rujukan utama; dipakai di ekspor POJS |
| `Unit Usaha` | Ya* | wajib untuk ekspor POJS (lihat Bagian 11 no. 1) |
| `Bagian`, `Jabatan` | Tidak | pelengkap organisasi |
| `Joindate`, `Tgl Efektif` | Tidak | format `DD/MM/YYYY` |
| `Reg No`, `Reg No AP1`, `Reg No AP2` | Tidak | referensi rantai approval PA |
| `Role`, `Groupings` | Ya | dasar kewenangan berjenjang (BR-102) |
| `Status Karyawan` | Ya | hanya status aktif yang dihitung di rekap |
| `No Telegram`, `Corporate Email` | Tidak | disiapkan untuk OTP login (Go-Live) |

---

*Dokumen ini adalah baseline. Perubahan aturan bisnis wajib memperbarui nomor `BO-xx`/`BR-xxx` terkait dan mencatatkannya pada versi dokumen.*

---

## 17. Riwayat Revisi

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.0 | 31 Des 2026 | Baseline rebuild — seluruh isi dokumen (`BO`, `BR`, `F`, `NFR`, `UAT`, Lampiran A–E). |
| 1.1 | 31 Des 2026 | **Bagian 11 dikunci**: 9 asumsi v1.0 menjadi keputusan `D-01`…`D-09`. Penanda `[ASUMSI]` pada BR-203, BR-702, BR-710, Lampiran B.3, dan Bagian 0 diperbarui merujuk `D-xx`. Tidak ada perubahan pada `BO-xx`, `BR-xxx`, `F-xx`, `NFR-xx`, `UAT-xx`. |













