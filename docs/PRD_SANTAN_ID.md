# Product Requirements Document (PRD)
## SANTAN — Aplikasi Continuous Improvement (Rebuild E-SANTAN)

| Kolom | Nilai |
|---|---|
| Versi Dokumen | 1.0 |
| Status | Final — turunan langsung BRD v1.1 |
| Tanggal | 31 Desember 2026 |
| Dokumen Induk | `docs/BRD_SANTAN_ID.md` v1.1 (`BO-xx`, `BR-xxx`, `D-01`…`D-09`) |
| Dokumen Lanjutan | `docs/FRD_SANTAN_ID.md` v1.0 — kode `FR-<MODUL>-xxx` |
| Sistem Terkait | One Performance System (PA) — modul POJS RSUP Group |
| Fase | Fase 1 — Demo (SANTAN mandiri) · Fase 2 — Go-Live (integrasi POJS) |
| Kode ID | `PR-xxx` |
| Prioritas | `MUST` / `SHOULD` / `COULD` (MoSCoW) |

---

## 0. Cara Membaca Dokumen Ini

| Urutan | Dokumen | Menjawab | Kode |
|---|---|---|---|
| 1 | `BRD_SANTAN_ID.md` | Mengapa SANTAN dibangun & aturan bisnis yang tidak boleh dilanggar | `BO-xx`, `BR-xxx`, `D-xx` |
| 2 | **`PRD_SANTAN_ID.md`** (dokumen ini) | Apa yang dibangun: peran, modul, fitur, alur pengguna, rencana rilis | `PR-xxx` |
| 3 | `FRD_SANTAN_ID.md` | Bagaimana tepatnya sistem berperilaku: state machine, formula, skema tabel, API, validasi | `FR-<MODUL>-xxx` |

**Aturan keterlacakan:** setiap `PR-xxx` merujuk ≥1 `BR-xxx` (matriks di §8); setiap `FR-xxx` merujuk ≥1 `PR-xxx`.
**Bila terjadi konflik:** `BR-xxx` dan `D-xx` menang atas `PR-xxx` — PRD tidak boleh melonggarkan aturan bisnis.
**Keputusan asumsi** yang mempengaruhi PRD dirujuk sebagai `D-xx` (BRD Bagian 11, dikunci 31 Des 2026).

**Label fase:** `[DEMO]` = Tahap 1 (SANTAN mandiri, tanpa integrasi) · `[GO-LIVE]` = Tahap 2 (integrasi POJS RSUP) · `[KEDUA]` = dikerjakan pada kedua fase.
**Label prioritas:** `MUST` = wajib agar demo fungsional · `SHOULD` = penting, menyusul dalam gelombang rilis yang sama · `COULD` = nilai tambah, boleh ditunda.

---

## 1. Ringkasan Produk

**SANTAN** adalah aplikasi web internal Continuous Improvement (CI) pengganti **E-SANTAN** (Google Apps Script + Sheets + Form + Looker Studio). SANTAN mendigitalkan siklus CI *end-to-end*:

**Pengusulan ide → Penilaian ide → Tindak lanjut implementasi → Charter & presentasi panelis → Penilaian akhir → Laporan hasil & saving → Poin & hadiah → Rekap capaian CI per karyawan** (dengan batas siklus 1 Jan–30 Nov, `D-09`).

Keluaran akhir produk adalah **rekap capaian CI per karyawan per KODE KPI** yang pada `[DEMO]` diekspor sebagai file Excel **16 kolom** siap unggah ke POJS, dan pada `[GO-LIVE]` dikirim otomatis.

### 1.1 Masalah BRD → jawaban produk

| Masalah (BRD §2.2) | Jawaban produk | PR kunci |
|---|---|---|
| M1 otorisasi "kode akses" teks 8 karakter | Identitas karyawan + RBAC `Role`/`Groupings` yang diverifikasi server | PR-101, PR-102, PR-103 |
| M2 tidak ada audit trail standar | Audit trail menyeluruh: pelaku, waktu, sebelum → sesudah | PR-104 |
| M3 master karyawan ganda | Satu master resmi dari PA melalui upload Excel tervalidasi | PR-201 |
| M4 nilai & status tersebar, bergantung rumus sheet | Aturan & formula menjadi kode teruji + data konfigurasi | PR-202, PR-801, PR-802 |
| M5 dashboard bergantung Looker eksternal | Dashboard & leaderboard di dalam aplikasi | PR-108 |
| M6 tidak ada integrasi ke PA | Ekspor 16 kolom (demo) → kirim otomatis per Unit Usaha (Go-Live) | PR-802, PR-803 |
| M7 upload manual POJS rawan typo/duplikat | Nama/divisi/departemen dari master + validasi setara parser POJS | PR-201, PR-802 |
| M8 ketergantungan ekosistem Google | Stack React + Supabase + Vercel (mandiri) | §11 |

### 1.2 Ruang lingkup produk
Modul **F-01…F-19** BRD Bagian 8 seluruhnya masuk lingkup PRD ini; pembagian fasenya ada di §7.
Hal yang **tidak** dibangun SANTAN: perhitungan `TOTAL NILAI`, `FINAL SCORE`, `STATUS` approval POJS, payroll, pembayaran hadiah (rinci di §9).

---

## 2. Pengguna, Peran, dan Kewenangan

### 2.1 Peran pengguna (mengacu BRD §5.1)

| Peran | Kebutuhan utama | PR utama |
|---|---|---|
| **Karyawan / Pengusul** | Mengisi Form Ideation, memeriksa status idenya tanpa login, melihat saldo poin, menukar hadiah, mengunduh dokumen publik | PR-301, PR-302, PR-703, PR-705 |
| **PIC Departemen / CI Advocate** | Menilai ide departemennya, mengelola tindak lanjut, membentuk tim, mengisi charter & laporan hasil | PR-303, PR-401, PR-404, PR-501, PR-601 |
| **Panelis** | Memberi skor charter & penilaian akhir melalui sesi bertoken + verifikasi nama & 4 digit NIK | PR-503, PR-504 |
| **Komite CI** | Menjadwalkan sesi, menetapkan nilai akhir konsensus, verifikasi saving, mengatur standar poin/katalog/kriteria, koreksi poin | PR-502, PR-505, PR-602, PR-701, PR-706 |
| **Finance** (dapat digabung Komite) | Memverifikasi komponen saving (nilai terverifikasi, HARD/SOFT) | PR-602 |
| **Administrator / HR ICF** | Upload master karyawan, konfigurasi unit/departemen/parameter, ekspor & kirim POJS | PR-201, PR-105, PR-802, PR-803 |
| **Atasan berjenjang** (GM/Director/BOD) | Melihat dashboard & capaian CI sesuai cakupannya | PR-103, PR-108 |

### 2.2 Aturan kewenangan yang mengikat produk
- Kewenangan dihitung dari **`Role` + `Groupings`** master karyawan (BR-102) — bukan teks jabatan.
- Penilaian ide hanya oleh pengguna berwenang atas **departemen ide**; Komite CI (cakupan semua departemen) boleh menilai semua departemen (BR-103).
- Karyawan tanpa fungsi approver hanya melihat datanya sendiri (BR-104).
- Aksi Komite & Finance dibatasi sesuai perannya (BR-105).
- Semua pemeriksaan wewenang dilakukan **di server** (BR-106, BR-809); menyembunyikan menu bukan kontrol keamanan.
- Login Fase Demo: `ID Karyawan` + 4 digit terakhir NIK, sesi ditandatangani server (D-08, BR-101).

### 2.3 Pihak terkait di PA/POJS (tidak dikelola SANTAN)
Verifikator POJS = Komite / PIC CI Unit Usaha; Approver 1/2 POJS tetap di PA (BRD §5.3, BR-712).

---

## 3. Peta Modul → PR

| Modul BRD | Nama | PR | Fase |
|---|---|---|---|
| F-01 | Master Karyawan | PR-201 | DEMO |
| F-02 | Master KPI CI | PR-202 | KEDUA |
| F-03 | Pelatihan CI | PR-203 | KEDUA |
| F-04 | Form Ideation | PR-301, PR-302 | KEDUA |
| F-05 | Penilaian Ideation | PR-303 | KEDUA |
| F-06 | Implementasi (Kanban) | PR-401, PR-402, PR-403, PR-405 | KEDUA |
| F-07 | Tim Proyek | PR-404 | KEDUA |
| F-08 | Project Charter | PR-501, PR-502 | KEDUA |
| F-09 | Jadwal & Sesi Panelis | PR-503 | KEDUA |
| F-10 | Penilaian Akhir | PR-504, PR-505, PR-506 | KEDUA |
| F-11 | Hasil & Saving | PR-601, PR-602 | KEDUA |
| F-12 | Poin & Hadiah | PR-701, PR-702, PR-703, PR-704, PR-705, PR-706 | KEDUA |
| F-13 | Dashboard & Leaderboard | PR-108 | KEDUA |
| F-14 | Dokumen & Template | PR-106 | KEDUA |
| F-15 | Pengaturan & Pengingat | PR-105 | KEDUA |
| F-16 | Rekap & Ekspor POJS | PR-801, PR-802 | DEMO |
| F-17 | Kirim ke POJS | PR-803 | GO-LIVE |
| F-18 | Audit Trail | PR-104 | KEDUA |
| F-19 | Notifikasi | PR-107 | KEDUA |
| — | Fondasi akses, RBAC, sesi | PR-101, PR-102, PR-103 | KEDUA |
| — | Sinkronisasi master karyawan dari PA | PR-804 | GO-LIVE |

---

## 4. Spesifikasi PR per Kelompok

### 4.1 Fondasi akses & tata kelola (`PR-1xx`)

**PR-101 — Autentikasi & Sesi** · `[KEDUA]` · `MUST` · Aktor: semua pengguna
- **Tujuan:** identitas karyawan terverifikasi menggantikan "kode akses" teks E-SANTAN.
- **Alur:** buka aplikasi → isi `ID Karyawan` + 4 digit terakhir NIK → server mencocokkan ke master karyawan → sesi bertanda tangan (cookie HttpOnly) → peran & cakupan dihitung server. `[GO-LIVE]` login diganti OTP Telegram/Email PA.
- **Aturan:** BR-101, BR-106, BR-809, D-08.

**PR-102 — RBAC `Role` + `Groupings`** · `[KEDUA]` · `MUST` · Aktor: Administrator, semua pengguna
- **Tujuan:** kewenangan berjenjang yang benar dan dapat diuji.
- **Alur:** master karyawan (`Role`, `Groupings`) → pemetaan ke peran aplikasi (Karyawan, PIC Departemen, CI Advocate, Panelis, Komite CI, Finance, Administrator) → matriks izin per aksi → dicek di server pada setiap permintaan.
- **Aturan:** BR-102, BR-103, BR-105, BR-106.

**PR-103 — Cakupan Data & Visibilitas** · `[KEDUA]` · `MUST` · Aktor: semua peran
- **Tujuan:** setiap orang hanya melihat data dalam cakupannya (diri sendiri → Bagian → Departemen → Divisi → Unit → Group).
- **Alur:** cakupan dihitung dari `Role`+`Groupings` → daftar/detail/ekspor difilter di server → karyawan tanpa fungsi approver hanya melihat datanya sendiri.
- **Aturan:** BR-102, BR-104, BR-809.

**PR-104 — Audit Trail** · `[KEDUA]` · `MUST` · Aktor: Komite, Administrator, auditor internal
- **Tujuan:** setiap aksi penting dapat dipertanggungjawabkan.
- **Alur:** aksi penilaian ide, perubahan status, tim, charter, persetujuan, nilai akhir, laporan/saving, poin, hadiah, master karyawan, master KPI, ekspor/kirim POJS → baris audit (pelaku, waktu, modul, entitas/IDEA CODE, aksi, nilai sebelum → sesudah, alasan) → layar filter + ekspor. Log tidak dapat diubah pengguna.
- **Aturan:** BR-803, BR-804, BO-02, NFR-04.

**PR-105 — Pengaturan & Pengingat** (F-15) · `[KEDUA]` · `MUST` · Aktor: Administrator, Komite CI
- **Tujuan:** ambang, bobot, kriteria, dan SLA menjadi data konfigurasi — bukan konstanta kode.
- **Alur:** kelola kriteria charter (5 pilar) & kriteria akhir (SS 9 item, QCC/QCP 11 item DMAIC) beserta panduan skor 1–5 → pengingat/SLA (default ide 7 hari, antrean 30 hari, laporan 7 hari, verifikasi 0 hari) → master unit/departemen → akses & peran → parameter sistem (kuota ide per orang per tahun, default 5) → simpan + audit.
- **Aturan:** BR-801, BR-803, NFR-09, BR-606.

**PR-106 — Dokumen & Template** (F-14) · `[KEDUA]` · `SHOULD` · Aktor: Administrator, semua pengguna
- **Tujuan:** satu tempat materi CI yang hak lihatnya diatur per peran.
- **Alur:** Administrator mengelola dokumen (`JUDUL`, `KATEGORI` Materi/Template/Panduan/Referensi Project, `UNTUK` SEMUA/KARYAWAN/PIC/KOMITE, link/berkas, jenis, keterangan, tampil di form, aktif) → pengguna melihat sesuai perannya → buka/unduh; dokumen bertanda "tampil di form" muncul di Form Ideation.
- **Aturan:** BR-808, BR-105, BR-104.

**PR-107 — Notifikasi "Perlu Tindakan"** (F-19) · `[KEDUA]` · `SHOULD` · Aktor: semua peran pengelola
- **Tujuan:** pekerjaan yang tertunda terlihat tanpa harus mencari.
- **Alur:** blok "Perlu tindakan" di beranda per peran: presentasi charter perlu dijadwalkan, penilaian akhir perlu dijadwalkan, proyek di antrean, laporan belum dikirim, verifikasi menunggu → tiap item menampilkan umur & status SLA (hijau/kuning/merah) → klik menuju objek terkait.
- **Aturan:** BR-802, BR-801, BR-317.

**PR-108 — Dashboard & Leaderboard** (F-13) · `[KEDUA]` · `SHOULD` · Aktor: Komite, Administrator, atasan berjenjang
- **Tujuan:** metrik CI tersedia di dalam aplikasi (tanpa Looker Studio eksternal).
- **Alur:** kartu metrik (ide diajukan, ide direkomendasikan, proyek berjalan, proyek selesai, rasio partisipasi) → saving terverifikasi vs target → partisipasi per departemen → ide masuk & dinilai per bulan → kontribusi departemen → leaderboard → lead time. Filter: tahun siklus, unit usaha, divisi, departemen; data difilter sesuai cakupan (PR-103).
- **Aturan:** BO-06, BR-507, BR-104, BR-102, D-09.

### 4.2 Master data (`PR-2xx`)

**PR-201 — Upload Master Karyawan** (F-01) · `[DEMO]` · `MUST` · Aktor: Administrator / HR ICF
- **Tujuan:** satu master karyawan resmi dari PA, tervalidasi, sebagai rujukan seluruh modul.
- **Alur:** unduh template (18 kolom baku PA + kolom ke-19 `Unit Usaha`, Lampiran E) → unggah Excel → validasi per baris (wajib: `ID Karyawan`, `Nama`, `Divisi`, `Departement`, `Role`, `Groupings`, `Status Karyawan`, `Unit Usaha`; tanggal `DD/MM/YYYY`; `ID Karyawan` duplikat ditolak + nomor baris) → laporan baris gagal (dapat diunduh) → simpan sebagai **upsert** → penelusuran perubahan; daftar karyawan dengan pencarian & normalisasi nama/divisi/departemen.
- **Aturan:** BR-201…BR-208, D-01, D-07, Lampiran E.

**PR-202 — Master KPI CI (16 KODE)** (F-02) · `[KEDUA]` · `MUST` · Aktor: Administrator, Komite CI
- **Tujuan:** definisi indikator & formula menjadi data terkelola yang dapat diaudit.
- **Alur:** daftar 16 KODE (`CIA1-1…NON1-3`) dengan `PERAN`, `DEFINISI PERAN`, `INDIKATOR PENILAIAN`, `DEFINISI`, `BOBOT`, `TARGET DEFAULT`, `SATUAN`, `METODE PENGUKURAN`, `ATURAN`, `FORMULA`, penanda cap → ubah oleh Administrator/Komite → validasi Σ `BOBOT` per `PERAN` = 1,00 → audit + riwayat perubahan.
- **Aturan:** BR-209, BR-701, BR-704, Lampiran A.1/A.2, D-04, D-05.

**PR-203 — Pelatihan CI** (F-03) · `[KEDUA]` · `SHOULD` · Aktor: CI Advocate, Komite CI
- **Tujuan:** mencatat pelaksanaan pelatihan sebagai sumber angka `NILAI` beberapa KODE KPI.
- **Alur:** buat pelatihan (judul, tanggal, `NAMA TRAINER`, daftar peserta) → catat kehadiran, nilai post-test (%), umpan balik peserta (skala 1–5) → data menjadi bahan perhitungan `CIA1-2`, `CIA1-3`, `NON1-1`, `NON1-2`, `NON2-1`, `NON2-4`, `CIS2-2`, `CIS2-3` pada rekap (PR-801).
- **Aturan:** BO-06, BR-703, Lampiran A.2, D-09.

### 4.3 Ideation (`PR-3xx`)

**PR-301 — Form Ideation (wizard 4 langkah)** (F-04) · `[KEDUA]` · `MUST` · Aktor: Karyawan / Pengusul
- **Tujuan:** kanal pengusulan ide yang terstruktur dan tervalidasi.
- **Alur:** **1) Identitas** — `NIK` + tombol **Cek NIK** mengisi Nama/Divisi/Departemen dari master → **2) Masalah** — Judul Rekomendasi Perbaikan, Scope Area, Deskripsi Kondisi Saat Ini, Dampak Masalah, Dokumentasi Masalah opsional (foto/PDF maks **5 MB**) → **3) Usulan** — Penyebab/Akar Masalah, Usulan Perbaikan, Perkiraan Biaya (opsional) → **4) Target** — pilih aspek **QCDSMPEI** (minimal 1 dari Quality, Cost, Delivery, Safety, Morale, Productivity, Environment, Image) + target per aspek → kirim → sistem membuat **IDEA CODE** `ID-<tahun>-<dept>-<urut>`.
- **Aturan:** BR-301, BR-303, BR-808, BR-206, D-08.

**PR-302 — Draft & "Cek status ide saya"** (F-04) · `[KEDUA]` · `MUST` · Aktor: Karyawan (publik untuk cek status)
- **Tujuan:** pengusul tidak kehilangan pekerjaan dan dapat memantau idenya tanpa login.
- **Alur:** simpan draft per langkah, lanjutkan draft, `Hapus Draft` dengan konfirmasi → halaman publik "Cek status ide saya": masukkan `NIK` atau `IDEA CODE` → tampil tahap terkini, rekomendasi, kategori proyek, status tindak lanjut, dan tanggal pembaruan terakhir (tanpa data pribadi lain).
- **Aturan:** BR-302, BR-104, BR-206.

**PR-303 — Penilaian Ideation (gate + skoring)** (F-05) · `[KEDUA]` · `MUST` · Aktor: PIC Departemen, CI Advocate, Komite CI
- **Tujuan:** penilaian ide yang konsisten, berambang, dan dapat diaudit.
- **Alur:** daftar ide + filter departemen/tahun/bulan + pencarian + status `Belum dinilai`/`Sudah dinilai` → **Tahap 1 — kriteria gugur** (4 kriteria aktif: `K3 (Safety)`, `Komplain Fasilitas`, `Kebijakan & Regulasi Perusahaan`, `Sekadar 'Restorasi' (Fungsi Semula)`; jawaban `Ya`/`Tidak` + catatan) → 1 jawaban `Ya` ⇒ `GUGUR - TIDAK LANJUT SKORING` + `TIDAK DIREKOMENDASIKAN` → **Tahap 2 — skoring 3 aspek (1–5)**: Problem Definition 30%, Impact & Scope 30%, ROI sederhana 40% → `NILAI = round(Σ(skor × bobot) / 5 × 100, 1 desimal)` → rekomendasi otomatis (`≥ 80` DIREKOMENDASIKAN; `65–79,9` PERLU REVISI / PEMATANGAN IDE; `< 65` TIDAK DIREKOMENDASIKAN) → `KATEGORI PROJECT` (`SS`/`QCC`/`QCP`) **wajib** bila `NILAI ≥ 65` → simpan. Penilaian ulang oleh reviewer lain **menimpa baris penilaian yang sama** (menyimpan reviewer & tanggal terakhir) sedangkan riwayat tetap di audit. Ide dengan `NILAI ≥ 65` **otomatis masuk ANTRIAN**.
- **Aturan:** BR-304…BR-309, BR-103, BR-105, BR-803.

### 4.4 Implementasi & tim (`PR-4xx`)

**PR-401 — Papan Kanban Tindak Lanjut** (F-06) · `[KEDUA]` · `MUST` · Aktor: PIC Departemen, CI Advocate, Komite CI
- **Tujuan:** memantau seluruh ide yang lolos penilaian sampai selesai/ditutup.
- **Alur:** papan **6 kolom** `ANTRIAN` · `PERSIAPAN & PERSETUJUAN` · `DIJALANKAN` · `SELESAI` · `DITUNDA` · `DITUTUP` → kartu menampilkan kategori proyek, umur antrean, status charter & kelengkapan tim → aksi `Jalankan`, `Tunda`, `Tutup`, `Tim`, `Riwayat`, `Jadwalkan penilaian` → setiap perubahan status wajib catatan dan tercatat di riwayat (tanggal, IDEA CODE, dari → ke, catatan, oleh, kendala). `SELESAI` hanya boleh dari `DIJALANKAN`.
- **Aturan:** BR-311, BR-312, BR-317, BR-318, BR-309.

**PR-402 — Penundaan, Penutupan & Lesson Learned** · `[KEDUA]` · `MUST` · Aktor: PIC Departemen, Komite CI
- **Tujuan:** alasan penundaan/penutupan terdokumentasi dan menjadi pembelajaran.
- **Alur:** `Tunda` → wajib memilih kendala (`Anggaran`, `Material / sparepart`, `Orang / SDM`, `Butuh dept lain`, `Lainnya` + catatan wajib) → `Tutup` → wajib alasan penutupan + **Lesson Learned** lengkap (penyebab: `Teknis tidak memungkinkan`, `Biaya / anggaran`, `SDM / waktu`, `Prioritas berubah`, `Ditolak panelis / pimpinan`, lainnya; uraian kejadian, pelajaran, rekomendasi, link dokumen) → ide yang pernah `DIJALANKAN` lalu `DITUTUP` dicatat **GAGAL** untuk keperluan poin (PR-702).
- **Aturan:** BR-313, BR-314, BR-319, BR-318.

**PR-403 — Gerbang Persetujuan & Gerbang Tim** · `[KEDUA]` · `MUST` · Aktor: PIC Departemen, Komite CI
- **Tujuan:** proyek tidak berjalan tanpa dasar yang sah.
- **Alur:** ide `QCC`/`QCP` tidak dapat `DIJALANKAN` sebelum panelis memberi `DISETUJUI`; `SS` tidak memerlukan persetujuan panelis → seluruh kategori tidak dapat `DIJALANKAN` untuk pertama kali sebelum **tim lengkap** (komposisi & ukuran: PR-404) → pelanggaran ditolak dengan pesan spesifik yang menyebut gerbang mana yang belum terpenuhi.
- **Aturan:** BR-315, BR-316, BR-312.

**PR-404 — Tim Proyek** (F-07) · `[KEDUA]` · `MUST` · Aktor: PIC Departemen, CI Advocate
- **Tujuan:** susunan tim yang sah dan menjadi dasar pembagian poin.
- **Alur:** tetapkan `CI SPONSOR` (wajib 1), `CI ADVOCATE` (opsional 1), `KETUA` (wajib 1), `ANGGOTA` (maks 20), `AHLI PENDUKUNG` (maks 10) dari master karyawan (cari nama/NIK, `NAMA TIM`) → validasi komposisi & ukuran inti (Ketua + Anggota): **SS 1–3 · QCC 3–8 · QCP 3–10** → simpan + audit. Keanggotaan dipakai menghitung poin tim (PR-702) dan menetapkan `PERAN` CI (D-02).
- **Aturan:** BR-316, BR-604, BR-607, D-02.

**PR-405 — Aging Antrean** · `[KEDUA]` · `MUST` · Aktor: PIC Departemen, Komite CI
- **Tujuan:** antrean tidak menumpuk tanpa keputusan.
- **Alur:** hitung umur antrean sejak ide masuk `ANTRIAN` → **> 3 bulan** ditandai "perlu dibahas"; **> 6 bulan** "wajib diputuskan" → tampil di kartu, filter, dan blok "Perlu tindakan" (PR-107).
- **Aturan:** BR-317, BR-801, BR-802.

### 4.5 Charter, presentasi & penilaian akhir (`PR-5xx`)

**PR-501 — Project Charter** (F-08) · `[KEDUA]` · `MUST` · Aktor: PIC Departemen, CI Advocate
- **Tujuan:** rencana proyek QCC/QCP terdokumentasi sebelum dijalankan.
- **Alur:** charter **wajib** untuk `QCC`/`QCP` (SS tidak wajib) → isi wajib: `Business Case`, `Peluang / Masalah`, `Goal Statement (Sasaran)`, `Project Scope`, `Target Selesai`; opsional: `Target Mulai`, `Milestone/Tahapan`, `Link Presentasi` → simpan draf, riwayat versi.
- **Aturan:** BR-401, BR-402, BR-803.

**PR-502 — Penilaian Charter & Keputusan Presentasi** · `[KEDUA]` · `MUST` · Aktor: Panelis, Komite CI
- **Tujuan:** menilai kualitas charter secara seragam dan memutuskan kelanjutannya.
- **Alur:** 5 pilar berbobot — Ketajaman Judul & Analisis Tema **20%**, Formulasi Target (SMART) **20%**, Kelayakan & Komposisi Tim **15%**, Rencana Kerja & Time Schedule (5W2H, DMAIC) **20%**, Potensi Benefit & Prediksi Risiko **25%**; `nilai pilar = bobot × skor(1–5) × 20`, total **0–100** → status: `> 85` APPROVED (High Potential); `70–85` APPROVED (Standard); `50–69` REVISED; `< 50` REJECTED / DROP → keputusan presentasi: `DIJADWALKAN`, `DISETUJUI`, `REVISI`, `DITOLAK`. Presentasi dapat berulang (ke-1, ke-2, …) dan **keputusan terakhir yang berlaku**; `DISETUJUI` membuka gerbang PR-403.
- **Aturan:** BR-403, BR-404, BR-405, BR-315.

**PR-503 — Jadwal & Sesi Panelis** (F-09) · `[KEDUA]` · `MUST` · Aktor: Komite CI, Panelis
- **Tujuan:** sesi penilaian terjadwal, terkendali token, dan terekam kehadirannya.
- **Alur:** jadwalkan presentasi charter / penilaian akhir (tanggal, jam, lokasi, daftar panelis) → sistem membuat **token/QR sesi** → panelis membuka sesi, verifikasi **nama panelis + 4 digit NIK** → komite membuka/menutup sesi → skor & tanda tangan panelis terkumpul → Berita Acara (PR-506). Nilai akhir hanya dapat dicatat bila sesi penilaian akhir sudah dijadwalkan (kecuali nilai akhir sudah ada sebelumnya).
- **Aturan:** BR-407, BR-409, BR-410.

**PR-504 — Penilaian Akhir** (F-10) · `[KEDUA]` · `MUST` · Aktor: Panelis, Komite CI
- **Tujuan:** menilai hasil proyek dengan kriteria baku.
- **Alur:** hanya setelah proyek `SELESAI` → kriteria **SS 9 item** (4 grup: Kualitas Ide & Orisinalitas, Pengembangan & Kreativitas Solusi, Dampak Hasil & Standarisasi) atau **QCC/QCP 11 item** dalam 5 tahap **DMAIC** (DEFINE, MEASURE, ANALYZE, IMPROVE, CONTROL) → `nilai item = bobot × skor(1–5) × 20`, total **0–100** → panelis mengirim skor lewat sesi bertoken; pengiriman ulang oleh panelis yang sama **mengganti** skor sebelumnya.
- **Aturan:** BR-406, BR-407, BR-501.

**PR-505 — Nilai Akhir Konsensus & Poin Tim** · `[KEDUA]` · `MUST` · Aktor: Komite CI
- **Tujuan:** satu angka resmi per proyek sebagai dasar poin dan laporan hasil.
- **Alur:** Komite menetapkan **nilai akhir konsensus** → dipetakan ke poin tim: `> 84,9` poin tertinggi; `70–84,9` poin tengah; `< 70` poin dasar → memicu pencatatan poin tahap `HASIL` (PR-702) dan membuka laporan hasil (PR-601).
- **Aturan:** BR-408, BR-409, BR-501, BR-602, BR-603.

**PR-506 — Berita Acara** · `[KEDUA]` · `SHOULD` · Aktor: Komite CI, Panelis
- **Tujuan:** bukti resmi hasil sesi yang dihasilkan aplikasi (bukan dokumen manual).
- **Alur:** per sesi (presentasi charter / penilaian akhir) aplikasi menyusun berita acara: tim, kriteria, skor tiap panelis, tanda tangan panelis, hasil resmi → dapat diunduh dari aplikasi dan tersimpan di Storage.
- **Aturan:** BR-410, BR-808, BR-803.

### 4.6 Hasil & saving (`PR-6xx`)

**PR-601 — Laporan Hasil Tim** (F-11) · `[KEDUA]` · `MUST` · Aktor: PIC Departemen, Ketua Tim
- **Tujuan:** tim melaporkan hasil & klaim saving secara terstruktur sebelum diverifikasi.
- **Alur:** terbuka setelah nilai akhir tersimpan dan proyek `SELESAI` → isi `No. SOP / WI`, realisasi target QCDSMPEI (aspek, target, `sebelum`, `sesudah`, capaian `TERCAPAI`/`SEBAGIAN`/`BELUM`; minimal 1 aspek dengan sebelum & sesudah), komponen saving bila **bukan** "tanpa saving finansial" (minimal 1 komponen dengan `dasar perhitungan` + `Link data / perhitungan`), biaya implementasi, biaya rutin tahun 1 → `Gross Klaim = Σ klaim komponen`; `Net Klaim = Gross − Biaya Implementasi − Biaya Rutin (tahun 1)` → kirim: `DRAF` → `DIKIRIM` (tidak dapat diubah tim) → hasil verifikasi `TERVERIFIKASI` (terkunci permanen) atau `KOREKSI`.
- **Aturan:** BR-501, BR-502, BR-503, BR-504.

**PR-602 — Verifikasi Saving (Komite / Finance)** · `[KEDUA]` · `MUST` · Aktor: Komite CI, Finance
- **Tujuan:** hanya saving yang terverifikasi dipakai sebagai angka capaian.
- **Alur:** daftar laporan `DIKIRIM` → verifikator menilai tiap komponen: `nilai terverifikasi` + jenis `HARD`/`SOFT` → keputusan `TERVERIFIKASI` atau `KOREKSI` (**catatan wajib** untuk KOREKSI); verifikator & tanggal wajib → `Net Terverifikasi = Σ nilai terverifikasi − Biaya Implementasi − Biaya Rutin` → jenis saving: `NON-FINANSIAL` (tanpa saving/semua 0), `HARD`, `SOFT`, `CAMPURAN` → hanya berstatus `TERVERIFIKASI` yang dipakai untuk laporan, dashboard, dan angka capaian CI.
- **Aturan:** BR-505, BR-506, BR-507, BR-105.

### 4.7 Poin & hadiah (`PR-7xx`)

**PR-701 — Standar Poin** · `[KEDUA]` · `MUST` · Aktor: Komite CI
- **Tujuan:** aturan pemberian poin menjadi data terkelola, bukan angka di kode.
- **Alur:** kelola poin tim per kategori & band skor (`SS` 10/20/30; `QCC` 100/150/200; `QCP` 150/200/250 untuk `< 70` / `70–84,9` / `> 84,9`) → bobot peran (`KETUA` 3, `ANGGOTA` 2, `AHLI PENDUKUNG` 1, `CI SPONSOR` 1, `CI ADVOCATE` 0) → poin per orang per tahap (`SS`: ide 1 / tolak 0 / setuju 0 / gagal 1; `QCC` & `QCP`: ide 1 / tolak 1 / setuju 2 / gagal 2) → kuota poin ide per orang per tahun (default **5**, 0 = tanpa batas) → perubahan **berlaku ke depan**: poin yang sudah tercatat tidak berubah → audit.
- **Aturan:** BR-603, BR-604, BR-605, BR-606, BR-608.

**PR-702 — Buku Poin Append-Only** (F-12) · `[KEDUA]` · `MUST` · Aktor: sistem, Komite CI
- **Tujuan:** mutasi poin yang dapat diaudit dan tidak dapat diubah diam-diam.
- **Alur:** catat mutasi per karyawan per tahap `IDE`, `CHARTER`, `GAGAL`, `HASIL` → pembagian poin tim: `poin orang = poin tim × bobot peran ÷ total bobot anggota bertim`, **dibulatkan ke bawah**, sisa pembulatan ke `KETUA` (bobot terbesar); `CI ADVOCATE` berbobot 0 → tanpa poin → poin tahap `IDE` & `CHARTER` bersifat **beku** (anggota yang masuk belakangan tidak ikut menerima poin charter) → ide ke-6 dst. dalam setahun tetap dinilai tetapi **tanpa poin ide** → kesalahan tidak diedit melainkan dikoreksi baris `KOREKSI` (pelaku, alasan, tanggal). Baris memuat `ID MUTASI`, `TANGGAL`, `NIK`, `NAMA`, `DEPT`, `JENIS`, `SUMBER`, `KATEGORI`, `PERAN`, `POIN`, `KETERANGAN`, `DICATAT OLEH`, `TAHAP`.
- **Aturan:** BR-601, BR-602, BR-604, BR-606, BR-607.

**PR-703 — Saldo & Buku Besar Poin** (F-12) · `[KEDUA]` · `MUST` · Aktor: Karyawan, Komite CI
- **Tujuan:** setiap karyawan melihat poin yang menjadi haknya secara transparan.
- **Alur:** saldo = Σ mutasi masuk − Σ terpakai − Σ ditahan → rincian mutasi per periode & sumber (ide/proyek) → riwayat penukaran → pencarian per NIK/nama untuk Komite.
- **Aturan:** BR-601, BR-608, BR-104.

**PR-704 — Katalog Hadiah** · `[KEDUA]` · `SHOULD` · Aktor: Komite CI, Administrator
- **Tujuan:** daftar hadiah yang dapat ditukar dengan poin.
- **Alur:** kelola `ID HADIAH`, nama hadiah, poin, stok, batas per orang per tahun, link foto, keterangan, aktif/nonaktif → hadiah **nonaktif tidak tampil** di portal → stok berkurang saat hadiah diserahkan.
- **Aturan:** BR-610, BR-105.

**PR-705 — Penukaran Hadiah** · `[KEDUA]` · `MUST` · Aktor: Karyawan, Komite CI
- **Tujuan:** penukaran poin tercatat dan saldo terkendali.
- **Alur:** portal karyawan (nama + 4 digit NIK) → tampil hadiah aktif dengan stok > 0 dan sisa kuota per orang → ajukan → **poin ditahan** → status `DIAJUKAN` → diproses Komite menjadi `SIAP DIAMBIL` → diserahkan (cek ID card): **poin dipotong** dan stok berkurang → pembatalan mengembalikan poin penuh.
- **Aturan:** BR-609, BR-610, BR-105.

**PR-706 — Koreksi Manual & Hitung Poin Tertinggal** · `[KEDUA]` · `SHOULD` · Aktor: Komite CI
- **Tujuan:** memastikan tidak ada poin yang tertinggal atau salah catat.
- **Alur:** jalankan **Hitung poin tertinggal** → sistem membandingkan hak poin (ide/proyek yang memenuhi syarat) dengan isi Buku Poin → menghasilkan usulan baris `MASUK`/`KOREKSI` untuk ditinjau Komite → Komite setujui → baris tercatat. **Koreksi manual**: pilih karyawan, jumlah poin, alasan wajib → baris `KOREKSI`.
- **Aturan:** BR-611, BR-601, BR-105, BR-803.

### 4.8 Rekap, ekspor & integrasi (`PR-8xx`)

**PR-801 — Rekap Capaian CI Internal (19 kolom)** · `[DEMO]` · `MUST` · Aktor: sistem, Komite CI, Administrator
- **Tujuan:** menghasilkan angka capaian CI per karyawan per KODE KPI secara otomatis.
- **Alur:** ambil karyawan **aktif** (BR-207) → tetapkan `PERAN` (D-02) → hitung `NILAI` per `METODE PENGUKURAN` (Lampiran A.2) → `SCORE` = formula KODE (Lampiran A.1; D-04, D-05) → `TOTAL NILAI = Σ SCORE` dan `STATUS` internal (D-06) → tampilkan format internal **19 kolom** (Lampiran B.1) dengan pratinjau & filter unit/divisi/departemen/tahun → `NILAI = "-"` bila data tidak tersedia dan `SCORE = 0`.
- **Aturan:** BR-701, BR-702, BR-703, BR-704, BR-705, BR-706, BR-207, D-02, D-04, D-05, D-06, D-09.

**PR-802 — Ekspor 16 Kolom Siap Unggah POJS** (F-16) · `[DEMO]` · `MUST` · Aktor: Administrator, Komite CI
- **Tujuan:** satu klik menghasilkan file yang lolos parser POJS tanpa perbaikan manual.
- **Alur:** dari rekap (PR-801) → susun file Excel **16 kolom** dengan judul & urutan persis: `No; ID KARYAWAN; NAMA; UNIT USAHA; DIVISI; DEPARTEMEN; PERAN; DEFINISI PERAN; KODE; INDIKATOR PENILAIAN; DEFINISI; NILAI; BOBOT; TARGET; SCORE; DATA PENDUKUNG` → `DATA PENDUKUNG` mengikuti format baku D-03 → kolom internal **tidak** diekspor (`STATUS`, `TOTAL NILAI`, `METODE PENGUKURAN`, `UOM`, `FORMULA SCORE`) dan `FINAL SCORE` tidak dikirim → validasi pra-unduh setara parser POJS (kolom wajib `ID KARYAWAN`, `NAMA`, `UNIT USAHA`; duplikat ID + nama sama = multi-baris indikator sah; duplikat ID + nama beda = error; angka `0.2`/`0,2`/`20%` diterima) → log ekspor (pelaku, waktu, jumlah baris, tahun siklus) → Administrator mengunggah manual ke `/monitoring/project` tab **RSUP Group** pada status `Draft`.
- **Aturan:** BR-705, BR-707, BR-708, BR-709, BR-710, BR-711, D-01, D-03.

**PR-803 — Kirim Otomatis ke POJS** (F-17) · `[GO-LIVE]` · `MUST` · Aktor: Administrator, Komite CI
- **Tujuan:** menghilangkan unggah Excel manual (BO-04).
- **Alur:** pilih tahun siklus & `UNIT USAHA` → kirim **batch per Unit Usaha** dengan token layanan → kunci idempotensi (`ID KARYAWAN`, `UNIT USAHA`, tahun siklus, versi) sehingga kirim ulang versi sama tidak menambah baris → status kirim per batch: `Belum dikirim`, `Terkirim`, `Diverifikasi`, `Revisi`, `Ditolak` beserta waktu, aktor, catatan → gagal: retry dengan backoff, log error, data tidak hilang → hasil verifikasi POJS dicatat; perbaikan dilakukan **di SANTAN** lalu kirim ulang → mode unggah manual tetap tersedia sebagai fallback.
- **Aturan:** BR-712, BR-713, BR-803, BR-804, BR-809.

**PR-804 — Sinkronisasi Master Karyawan dari PA** · `[GO-LIVE]` · `SHOULD` · Aktor: Administrator / HR ICF
- **Tujuan:** master karyawan selalu selaras dengan PA tanpa unggah manual.
- **Alur:** sinkronisasi otomatis/terjadwal (atau unggah berkala) dengan kunci `ID Karyawan` → **upsert** → transaksi yang mereferensikan karyawan tidak pernah dihapus → hanya karyawan aktif dihitung pada rekap.
- **Aturan:** BR-201, BR-203, BR-207, BR-208, D-01.

---

## 5. Alur Pengguna End-to-End

### 5.1 Karyawan / Pengusul
1. Login dengan `ID Karyawan` + 4 digit terakhir NIK (PR-101).
2. Mengisi **Form Ideation** 4 langkah (PR-301); draft dapat disimpan & dilanjutkan (PR-302).
3. Menerima **IDEA CODE**; memantau kemajuan lewat "Cek status ide saya" tanpa login (PR-302).
4. Setelah proyek selesai & dinilai: poin masuk ke Buku Poin (PR-702) → saldo terlihat (PR-703) → menukar hadiah (PR-705).

### 5.2 PIC Departemen / CI Advocate
1. Menilai ide departemennya: kriteria gugur → skoring 3 aspek → rekomendasi & kategori (PR-303).
2. Ide dengan `NILAI ≥ 65` otomatis masuk `ANTRIAN` → dikelola di papan Kanban (PR-401).
3. Membentuk **tim proyek** (PR-404), mengisi **charter** untuk QCC/QCP (PR-501), mengajukan presentasi (PR-502).
4. Menjalankan proyek setelah gerbang persetujuan & gerbang tim terpenuhi (PR-403); menandai `SELESAI`, atau `DITUNDA`/`DITUTUP` dengan Lesson Learned (PR-402).
5. Setelah nilai akhir konsensus: mengisi **Laporan Hasil** (PR-601) → kirim → menunggu verifikasi (PR-602).

### 5.3 Panelis
1. Komite menjadwalkan sesi dan menerbitkan token/QR (PR-503).
2. Panelis memverifikasi **nama + 4 digit NIK**, lalu mengisi skor charter 5 pilar (PR-502) atau kriteria penilaian akhir (PR-504).
3. Berita acara sesi terbit otomatis (PR-506).

### 5.4 Komite CI / Finance
1. Memantau blok "Perlu tindakan" (PR-107) dan dashboard (PR-108).
2. Menjadwalkan sesi (PR-503), menetapkan **nilai akhir konsensus** (PR-505), memverifikasi atau mengoreksi saving (PR-602).
3. Mengelola **Standar Poin** (PR-701), katalog hadiah (PR-704), memproses penukaran (PR-705), menjalankan hitung poin tertinggal & koreksi (PR-706).
4. Memeriksa rekap internal (PR-801) dan mengekspor file 16 kolom (PR-802); `[GO-LIVE]` mengirim ke POJS (PR-803).

### 5.5 Administrator / HR ICF
1. Mengunggah **master karyawan** (PR-201) dan menindaklanjuti laporan baris gagal.
2. Mengatur kriteria, pengingat/SLA, unit & departemen, akses & peran (PR-105) serta dokumen & template (PR-106).
3. `[GO-LIVE]` menjalankan sinkronisasi master karyawan dari PA (PR-804) dan memantau status kirim POJS (PR-803).

---

## 6. Rencana Rilis

### 6.1 Tahap 1 — Fase Demo `[DEMO]`
Lingkup: seluruh PR berlabel `MUST` + `SHOULD` pada `[DEMO]`/`[KEDUA]`; **tanpa integrasi** ke PA/POJS; data uji/demo mulai bersih (D-07).

| Gelombang | Isi | PR |
|---|---|---|
| **G1 — Fondasi** | akses & sesi, RBAC, cakupan data, audit trail, pengaturan, master karyawan, master KPI | PR-101, PR-102, PR-103, PR-104, PR-105, PR-201, PR-202 |
| **G2 — Ideation & implementasi** | form ide, penilaian ide, papan Kanban, tim proyek, penundaan/penutupan, aging | PR-301, PR-302, PR-303, PR-401, PR-402, PR-403, PR-404, PR-405 |
| **G3 — Charter & hasil** | charter, penilaian charter, sesi panelis, penilaian akhir, laporan hasil, verifikasi saving, pelatihan | PR-501, PR-502, PR-503, PR-504, PR-505, PR-506, PR-601, PR-602, PR-203 |
| **G4 — Poin, hadiah & lintas** | standar poin, buku poin, saldo, katalog, penukaran, koreksi, dokumen, notifikasi, dashboard | PR-701, PR-702, PR-703, PR-704, PR-705, PR-706, PR-106, PR-107, PR-108 |
| **G5 — Rekap & ekspor** | rekap internal 19 kolom, ekspor 16 kolom siap unggah POJS | PR-801, PR-802 |

**Kriteria keluar Fase Demo:**
1. `UAT-01`…`UAT-19` dan `UAT-21` lulus.
2. File ekspor **16 kolom** lolos parser POJS tanpa perubahan manual dan berhasil diunggah pada status `Draft` di tab **RSUP Group** (`UAT-16`).
3. Setiap aksi penilaian/status/poin tercatat di audit trail (`UAT-21`, BO-02).
4. Tidak ada nilai/ambang yang di-hardcode pada jalur produksi (BR-805, NFR-09).

### 6.2 Tahap 2 — Go-Live `[GO-LIVE]`

| Isi | PR |
|---|---|
| Kirim otomatis ke POJS per Unit Usaha (idempoten, batch, retry, status kirim) | PR-803 |
| Sinkronisasi master karyawan dari PA | PR-804 |
| Login OTP Telegram/Email PA menggantikan login internal (D-08) | PR-101 |
| Migrasi data E-SANTAN + uji banding (D-07) | pekerjaan data, bukan PR fungsional |

**Kriteria keluar Go-Live:** `UAT-20` lulus (kirim ulang versi sama tidak menggandakan baris); POJS menerima batch per Unit Usaha dan membentuk antrean Verifikator → Approver 1 → Approver 2; ≥ 99% baris rekap cocok terhadap master PA (BO-05).

### 6.3 Urutan ketergantungan utama
`PR-101 → PR-102 → PR-103 → (PR-201 + PR-202) → PR-301 → PR-303 → PR-401 → PR-404 → PR-501 → PR-502 → PR-503 → PR-504 → PR-505 → PR-601 → PR-602 → PR-701 → PR-702 → PR-801 → PR-802 → (PR-803 + PR-804)`

---

## 7. Matriks Keterlacakan PR → BR

| PR | Nama singkat | Merujuk `BR-xxx` | Tujuan bisnis |
|---|---|---|---|
| PR-101 | Autentikasi & sesi | BR-101, BR-106, BR-809 | BO-02 |
| PR-102 | RBAC `Role` + `Groupings` | BR-102, BR-103, BR-105, BR-106 | BO-02 |
| PR-103 | Cakupan data & visibilitas | BR-102, BR-104, BR-809 | BO-02 |
| PR-104 | Audit trail | BR-803, BR-804 | BO-02 |
| PR-105 | Pengaturan & pengingat | BR-801, BR-803, BR-606 | BO-01 |
| PR-106 | Dokumen & template | BR-808, BR-105, BR-104 | BO-01 |
| PR-107 | Notifikasi "perlu tindakan" | BR-802, BR-801, BR-317 | BO-01 |
| PR-108 | Dashboard & leaderboard | BR-507, BR-104, BR-102 | BO-06 |
| PR-201 | Upload master karyawan | BR-201…BR-208 | BO-01, BO-05 |
| PR-202 | Master KPI CI | BR-209, BR-701, BR-704 | BO-01, BO-03 |
| PR-203 | Pelatihan CI | BR-703 | BO-06 |
| PR-301 | Form ideation | BR-301, BR-303, BR-808, BR-206 | BO-01 |
| PR-302 | Draft & cek status ide | BR-302, BR-104, BR-206 | BO-01 |
| PR-303 | Penilaian ideation | BR-304…BR-309, BR-103, BR-105 | BO-02 |
| PR-401 | Papan Kanban | BR-311, BR-312, BR-317, BR-318 | BO-01 |
| PR-402 | Penundaan, penutupan & Lesson Learned | BR-313, BR-314, BR-319 | BO-01 |
| PR-403 | Gerbang persetujuan & gerbang tim | BR-315, BR-316, BR-312 | BO-02 |
| PR-404 | Tim proyek | BR-316, BR-604, BR-607 | BO-01 |
| PR-405 | Aging antrean | BR-317, BR-801, BR-802 | BO-01 |
| PR-501 | Project charter | BR-401, BR-402 | BO-01 |
| PR-502 | Penilaian charter & keputusan presentasi | BR-403, BR-404, BR-405, BR-315 | BO-02 |
| PR-503 | Jadwal & sesi panelis | BR-407, BR-409, BR-410 | BO-02 |
| PR-504 | Penilaian akhir | BR-406, BR-407, BR-501 | BO-02 |
| PR-505 | Nilai akhir konsensus & poin tim | BR-408, BR-409, BR-501, BR-602, BR-603 | BO-02 |
| PR-506 | Berita acara | BR-410, BR-808 | BO-02 |
| PR-601 | Laporan hasil tim | BR-501, BR-502, BR-503, BR-504 | BO-01 |
| PR-602 | Verifikasi saving | BR-505, BR-506, BR-507, BR-105 | BO-02 |
| PR-701 | Standar poin | BR-603, BR-604, BR-605, BR-606, BR-608 | BO-01 |
| PR-702 | Buku poin append-only | BR-601, BR-602, BR-604, BR-606, BR-607 | BO-02 |
| PR-703 | Saldo & buku besar poin | BR-601, BR-608, BR-104 | BO-01 |
| PR-704 | Katalog hadiah | BR-610, BR-105 | BO-01 |
| PR-705 | Penukaran hadiah | BR-609, BR-610, BR-105 | BO-01 |
| PR-706 | Koreksi poin & hitung poin tertinggal | BR-611, BR-601, BR-105 | BO-02 |
| PR-801 | Rekap capaian CI internal | BR-701, BR-702, BR-703, BR-704, BR-705, BR-706, BR-207 | BO-03, BO-08 |
| PR-802 | Ekspor 16 kolom siap unggah POJS | BR-705, BR-707, BR-708, BR-709, BR-710, BR-711 | BO-03 |
| PR-803 | Kirim otomatis ke POJS | BR-712, BR-713, BR-803, BR-809 | BO-04 |
| PR-804 | Sinkronisasi master karyawan PA | BR-201, BR-203, BR-207, BR-208 | BO-05 |

Setiap `PR-xxx` di atas merujuk **≥ 1 `BR-xxx`** sesuai aturan keterlacakan BRD §0.

---

## 8. Keputusan Asumsi (`D-xx`) dan Dampaknya pada PRD

| Keputusan | Ringkasan (BRD Bagian 11) | PR terdampak |
|---|---|---|
| **D-01** | `Unit Usaha` wajib pada template upload master karyawan (kolom ke-19); baris tanpa unit ditolak | PR-201, PR-802, PR-804 |
| **D-02** | `PERAN` CI ditetapkan otomatis oleh mesin aturan + override Administrator beraudit | PR-102, PR-404, PR-801 |
| **D-03** | Format `DATA PENDUKUNG` dikunci sesuai Lampiran B.3 | PR-802 |
| **D-04** | `CIS1-1` & `CIS1-2` memakai default POJS ber-cap `MIN(NILAI/TARGET,1)*BOBOT` | PR-202, PR-801, PR-802 |
| **D-05** | `NON1-2` = `MIN((NILAI/100)/TARGET,1)*BOBOT`; `CIS2-4` & `CIA1-2` tanpa cap | PR-202, PR-801 |
| **D-06** | `STATUS` internal rekap = banding `TOTAL NILAI ≥ 0,7`; tidak diekspor | PR-801 |
| **D-07** | Fase Demo mulai bersih; migrasi E-SANTAN dikerjakan Tahap 2 | PR-201, §6.2 |
| **D-08** | Login Fase Demo: `ID Karyawan` + 4 digit terakhir NIK, sesi server-side | PR-101, PR-302, PR-705 |
| **D-09** | Siklus 1 Jan – 30 Nov; transaksi Desember di luar capaian siklus | PR-108, PR-203, PR-801 |

---

## 9. Di Luar Lingkup

1. Perubahan modul PA selain POJS (KPI Business, KPI Individu, SMART Goals, Appraisal Form, Managerial Skill, Inter-Department Feedback, Kalibrasi, Management Interview, Login/OTP PA).
2. Varian **Sambu Group** pada POJS (`resolveProjectScheme = standard`) — SANTAN hanya menyuplai varian `rsup_group`.
3. Perhitungan `TOTAL NILAI`, `FINAL SCORE`, dan `STATUS` approval POJS.
4. Payroll/penggajian dan pembayaran hadiah (SANTAN hanya mencatat status penukaran).
5. Aplikasi HR (`UPDATE TK`) sebagai sumber data resmi.
6. Pendaftaran formula `CIS1-*` ke `RSUP_PROJECT_FORMULA_MAP` POJS (D-04) — disampaikan terpisah kepada pemilik PA.

---

## 10. Ketergantungan & Risiko Produk

### 10.1 Ketergantungan
- **Master karyawan PA** (18 kolom + `Unit Usaha`) tersedia untuk Fase Demo (D-01).
- **Modul aktivasi/jadwal & scoring setting unit POJS** tersedia pada Go-Live (BRD §4.3).
- **Supabase `vwccjyjsrbtdvfnnxurn`**: ekstensi `pgcrypto` dan `uuid-ossp` sudah aktif, tetapi **belum ada tabel, RLS policy, bucket Storage, maupun user** (`docs/SESI_STATUS.md` §3) → seluruh skema dibuat dari nol di FRD.
- **Toolchain pengembangan**: Node 22 + pnpm 10.34.3 (`.mise.toml`) harus tersedia di lingkungan kerja.

### 10.2 Risiko utama
| Risiko | Mitigasi produk |
|---|---|
| Konfigurasi antar unit berbeda | kriteria & parameter disimpan sebagai data (PR-105), bukan konstanta kode |
| Data lama tidak lengkap | `NILAI = "-"` → `SCORE = 0`, baris tetap diekspor (BR-703, UAT-17) |
| Kirim ulang menggandakan baris | idempotensi (`ID KARYAWAN`, `UNIT USAHA`, tahun siklus, versi) pada PR-803 |
| Standar poin berubah setelah berjalan | Buku Poin append-only; perubahan hanya berlaku ke depan (PR-701, PR-702) |
| Performa pada data besar | paginasi server-side + index; target NFR-01 (< 3 detik) |

---

## 11. Arsitektur & Batasan Teknis

| Aspek | Ketentuan |
|---|---|
| Frontend | React 19 + Vite 8 + TypeScript 5.7 + Tailwind CSS 4 (scaffold Figma Make); pustaka pendukung: React Router 7, `@supabase/supabase-js`, `xlsx` (impor master & ekspor POJS), `recharts` (dashboard), `sonner` (notifikasi) |
| Data & berkas | Supabase PostgreSQL (`vwccjyjsrbtdvfnnxurn`) + Storage untuk lampiran (maks 5 MB, BR-808) |
| Aksi sensitif | dijalankan di server (`/api` Vercel) untuk RBAC, penilaian, poin, dan ekspor — payload klien tidak dipercaya (BR-106, BR-809) |
| Integrasi Go-Live | service-to-service dengan token layanan di environment variable (PR-803, BR-712) |
| Non-fungsional | mengikuti `NFR-01`…`NFR-10` BRD: performa < 3 detik, RBAC server, auditability, transaksi multi-tabel, i18n ID/EN, tanggal `DD/MM/YYYY` zona Asia/Jakarta |
| Lokalisasi | Bahasa Indonesia & English; angka format Indonesia (koma desimal) diterima pada input (NFR-08) |

---

## 12. Metrik Keberhasilan Produk

| Metrik | Target | Rujukan |
|---|---|---|
| Rekap capaian CI dihasilkan 1 klik | satu baris per (`ID KARYAWAN`, `KODE KPI`) untuk seluruh karyawan aktif | BO-03, PR-801 |
| File ekspor lolos parser POJS | tanpa perbaikan manual, per unit uji | BO-03, UAT-16 |
| Kesesuaian data karyawan dengan master PA | ≥ 99% baris (`ID KARYAWAN + UNIT USAHA + NAMA + DIVISI + DEPARTEMEN`) | BO-05 |
| Aksi penilaian/status/poin teraudit | 100% menyimpan pelaku + waktu + nilai sebelum → sesudah | BO-02 |
| Unggah manual Excel ke POJS | hilang pada Go-Live | BO-04 |
| Partisipasi & pelatihan terukur | tersedia per unit/divisi/departemen di dashboard | BO-06 |
| Siklus tahunan terkendali sampai cutoff | capaian dihitung s.d. 30 November | BO-08 |

---

## 13. Definisi Selesai (DoD) per PR

1. Perilaku sesuai §4 dan mematuhi seluruh `BR-xxx`/`D-xx` yang dirujuk; deviasi wajib disetujui pemilik proses dan dicatat di BRD.
2. Pemeriksaan wewenang & validasi dilakukan **di server**, dengan RLS terpasang pada tabel terkait.
3. Setiap aksi penting menghasilkan baris **audit trail** (PR-104).
4. Kriteria uji BRD yang terkait lulus (lihat `UAT-xx` pada kelompok PR di §4).
5. Tampilan mendukung Bahasa Indonesia & English; tanggal `DD/MM/YYYY`.
6. Dimensi `FR-<MODUL>-xxx` di `FRD_SANTAN_ID.md` mencantumkan PR ini sebagai rujukan.
7. Tidak ada nilai/ambang yang di-hardcode pada jalur produksi (BR-805, NFR-09).

---

## 14. Rujukan & Glosarium

- Istilah (`SS`, `QCC`, `QCP`, `DMAIC`, `QCDSMPEI`, `PERAN`, `KODE KPI`, `SCORE`, `POJS`, …) mengikuti **BRD §15 Glosarium**.
- Keputusan asumsi: **BRD Bagian 11** (`D-01`…`D-09`).
- Ketentuan teknis lanjutan (state machine, formula, skema tabel, API, validasi, kriteria uji) ditetapkan di **`FRD_SANTAN_ID.md`** dengan kode `FR-<MODUL>-xxx`.
- Status pekerjaan operasional & akses Supabase: **`docs/SESI_STATUS.md`**.

*PRD ini turunan langsung BRD v1.1. Perubahan lingkup produk wajib memperbarui nomor `PR-xxx` terkait dan mencatatkannya di riwayat revisi di bawah.*

---

## 15. Riwayat Revisi

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.0 | 31 Des 2026 | Dokumen awal: 37 `PR-xxx` diturunkan dari `BR-xxx` BRD v1.1, peta modul F-01…F-19, alur pengguna, rencana rilis 2 tahap / 5 gelombang, matriks keterlacakan, dampak `D-01`…`D-09`. |
