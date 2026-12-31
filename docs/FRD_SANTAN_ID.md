# Functional Requirements Document (FRD)
## SANTAN — Aplikasi Continuous Improvement (Rebuild E-SANTAN)

| Kolom | Nilai |
|---|---|
| Versi Dokumen | 1.4 |
| Status | **Seluruh skema G1–G5 terpasang di database** (49 tabel + 1 view, 33 migrasi) — perilaku server/HTTP masih dikerjakan |
| Tanggal | 31 Desember 2026 |
| Dokumen Induk | `BRD_SANTAN_ID.md` v1.1 (`BO-xx`, `BR-xxx`, `D-01`…`D-09`) · `PRD_SANTAN_ID.md` v1.0 (`PR-xxx`) |
| Kode ID | `FR-<MODUL>-xxx` |
| Backend | Supabase project `vwccjyjsrbtdvfnnxurn` — PostgreSQL schema `public` + Storage |
| Migrasi terpasang | **33 migrasi** (`00`…`08` = G1, `09`…`14` = G2, `15`…`22` = G3, `23`…`28` = G4, `29`…`32` = G5), 31 Des 2026 — lihat §4 |
| Verifikasi DB | `verify_g1.sql` → 11 tabel, 16 KPI (Σbobot = 1,00 per PERAN) · `verify_g2.sql` → 23 tabel, 4 kriteria gugur aktif, 3 kriteria skor 30/30/40 · `verify_g3.sql` → 38 tabel, 5 kriteria charter · `verify_g4.sql` → 44 tabel, 27 enum, view `v_saldo_poin`, 9 parameter poin · `verify_g5.sql` → **49 tabel**, RLS 49/49, 46 FK, 30 enum, 4 unique index kunci, kolom generated `rekap_baris.status_internal`, 0 hak `anon` |

---

## 0. Cara Membaca Dokumen Ini

| Urutan | Dokumen | Menjawab | Kode |
|---|---|---|---|
| 1 | `BRD_SANTAN_ID.md` | Mengapa & aturan bisnis yang tidak boleh dilanggar | `BO-xx`, `BR-xxx`, `D-xx` |
| 2 | `PRD_SANTAN_ID.md` | Apa yang dibangun (peran, modul, fitur, rilis) | `PR-xxx` |
| 3 | **`FRD_SANTAN_ID.md`** (dokumen ini) | Bagaimana tepatnya sistem berperilaku: skema, state machine, formula, API, validasi, kriteria uji | `FR-<MODUL>-xxx` |

**Aturan keterlacakan:** setiap `FR-<MODUL>-xxx` merujuk ≥1 `PR-xxx`; setiap `PR-xxx` merujuk ≥1 `BR-xxx`.
**Prioritas saat konflik:** `BR-xxx` > `PR-xxx` > `FR-xxx`. FRD tidak boleh melonggarkan aturan bisnis.

**Label status implementasi:**
- `[TERPASANG]` — skema & perilaku siap di atas tabel G1 (migrasi `00`…`08`, 31 Des 2026).
- `[TERPASANG-SKEMA]` — DDL sudah terpasang di Supabase (G2–G5, migrasi `09`…`32`, 31 Des 2026); perilaku server/HTTP masih dikerjakan.
- `[RENCANA-GO-LIVE]` — dikerjakan pada Tahap 2 (integrasi POJS RSUP; PRD §6.2).

**Pemetaan gelombang → PR** (PRD §6.1): G1 = PR-101…105, PR-201, PR-202 · G2 = PR-301…303, PR-401…405 · G3 = PR-501…506, PR-601, PR-602, PR-203 · G4 = PR-701…706, PR-106, PR-107, PR-108 · G5 = PR-801, PR-802.

---

## 1. Prinsip & Konvensi Teknis

### 1.1 Lingkungan
| Item | Nilai |
|---|---|
| Project | `vwccjyjsrbtdvfnnxurn` (`https://vwccjyjsrbtdvfnnxurn.supabase.co`) |
| Ekstensi aktif | `pgcrypto 1.3`, `uuid-ossp 1.1`, `pg_stat_statements 1.11`, `supabase_vault 0.3.2`, `plpgsql 1.0` |
| Skema data | `public` (satu skema; tidak ada skema khusus SANTAN) |
| Storage | bucket privat `santan-lampiran`, `file_size_limit = 5242880` (5 MB), tipe: `image/png, image/jpeg, image/webp, application/pdf` |
| Sumber DDL | `docs/sql/migrations/NN_<nama>.sql`; diterapkan lewat MCP `apply_migration` |
| Aturan | Tidak ada perubahan skema di luar berkas migrasi; setiap migrasi baru bernomor berikutnya dan **tidak boleh** memuat `drop table`/`truncate` (BR-804) |

### 1.2 Penamaan
- Tabel & kolom: **snake_case Bahasa Indonesia** (`master_karyawan`, `id_karyawan`, `diperbarui_pada`).
- Primary key: `id uuid default gen_random_uuid()`; tabel log append-only memakai `id bigserial`.
- Foreign key: `<entitas>_id` (mis. `unggah_id`).
- Enum: snake_case (`peran_ci`); nilai memakai kode bisnis (`CIS2`) atau `UPPER_SNAKE` (`PIC_DEPARTEMEN`).
- Index: `<tabel>_<kolom>_idx`; constraint: `<tabel>_<aturan>_cek` / `_unik`.
- Fungsi: kata kerja Indonesia (`set_diperbarui_pada`, `periksa_total_bobot_kpi`, `tolak_perubahan_audit`).

### 1.3 Waktu, angka, dan teks
- Kolom waktu: `timestamptz`; ditampilkan `DD/MM/YYYY HH:mm` zona **Asia/Jakarta** (BR-806).
- Tanggal murni: `date` (`join_date`, `tgl_efektif`), input & tampilan `DD/MM/YYYY` (BR-205).
- Angka: input menerima koma desimal Indonesia (`0,2`) dan persen (`20%`) pada impor/ekspor (NFR-08, BR-708); nilai disimpan `numeric`.
- Teks: `text`; batas panjang divalidasi via constraint pada kolom kunci.

### 1.4 Kunci bisnis & keutuhan data
- `master_karyawan.id_karyawan` **unik global** (= `NIK` SANTAN = `ID KARYAWAN` POJS) — BR-204.
- `master_kpi.kode` unik (`CIA1-1`…`NON1-3`) — BR-209, Lampiran A.1.
- Tidak ada *hard delete* data transaksi; penonaktifan memakai kolom `aktif` (BR-804, BR-208).
- Semua ID internal berupa UUID; kunci bisnis tetap disimpan sebagai kolom teks (`id_karyawan`, `kode`).

### 1.5 Keamanan (BR-106, BR-809, NFR-03)
- **RLS aktif pada seluruh tabel `public`** dengan **nol policy permissive** → *default deny* untuk `anon` dan `authenticated`.
- Hak tabel & sequence untuk `anon`/`authenticated` **dicabut** (terverifikasi: 0 baris `role_table_grants` untuk `anon`).
- Server aplikasi (`/api`, Fase Demo) mengakses database memakai `service_role` dan **wajib** memeriksa peran + cakupan pada setiap permintaan.
- Sesi: token acak ≥ 256 bit, disimpan sebagai hash (`sesi_pengguna.token_hash`), dikirim lewat cookie `HttpOnly` + `Secure` + `SameSite=Lax`; masa berlaku default **8 jam** (`kedaluwarsa_pada`).
- Tidak ada rahasia di klien; kunci POJS (Go-Live) disimpan di environment variable.

### 1.6 Kontrak audit (BR-803)
Setiap aksi berikut **wajib** menulis satu baris `audit_trail`: penilaian ide, perubahan status tindak lanjut, tim, charter, persetujuan/penilaian, nilai akhir, laporan hasil & saving, poin & hadiah, master karyawan, master KPI, pengaturan sistem, ekspor/kirim POJS.

| Kolom | Wajib | Keterangan |
|---|---|---|
| `pelaku_id_karyawan` | ya (kecuali aksi sistem) | ID Karyawan pelaku |
| `pelaku_nama`, `pelaku_peran` | ya | snapshot agar tetap terbaca bila peran berubah |
| `modul` | ya | `MASTER_KARYAWAN`, `MASTER_KPI`, `PENGATURAN`, … |
| `entitas`, `entitas_id` | ya | mis. `IDEA_CODE`/`ID-2026-DRP-07`, `ID_KARYAWAN`, `KODE_KPI` |
| `aksi` | ya | mis. `BUAT`, `UBAH`, `NONAKTIFKAN`, `NILAI`, `EKSPOR`, `KIRIM` |
| `nilai_sebelum`, `nilai_sesudah` | ya bila ada perubahan | JSON objek kolom yang berubah |
| `alasan` | wajib untuk aksi tertentu | koreksi saving, override peran, koreksi poin |
| `ip`, `user_agent` | dianjurkan | konteks permintaan |

`audit_trail` bersifat **append-only**: trigger `trg_audit_trail_append_only` menolak `UPDATE`/`DELETE` (SQLSTATE `42501`).

### 1.7 Bahasa & lokalisasi
Antarmuka mendukung Bahasa Indonesia & English (BR-807); pesan galat memakai kode `E-xxx` (§6) beserta terjemahannya; format tanggal mengikuti §1.3.

---

## 2. Skema Data

### 2.1 Enum `[TERPASANG]`
| Enum | Nilai | Dipakai pada | Rujukan |
|---|---|---|---|
| `peran_ci` | `CIS2`, `CIS1`, `CIA1`, `NON1`, `NON2` | `master_karyawan.peran_ci`, `master_kpi.peran` | BR-702, Lampiran A.1 |
| `peran_aplikasi` | `KARYAWAN`, `PIC_DEPARTEMEN`, `CI_ADVOCATE`, `PANELIS`, `KOMITE`, `FINANCE`, `ADMINISTRATOR` | `pengguna_peran.peran` | PR-102, BR-105 |
| `kategori_project` | `SS`, `QCC`, `QCP` | (G2) `ide.kategori_project` | BR-307 |

### 2.2 Tabel G1 `[TERPASANG]` — 11 tabel

| # | Tabel | Fungsi | Kolom kunci | Constraint penting |
|---|---|---|---|---|
| 1 | `master_unit_usaha` | Referensi unit usaha (sumber "saran isi" Unit Usaha, D-01) | `nama` (unik), `aktif` | panjang nama 1–128 |
| 2 | `master_departemen` | Referensi unit–divisi–departemen untuk validasi & saran | `unit_usaha`, `divisi`, `departemen`, `aktif` | unik (`unit_usaha`,`divisi`,`departemen`) |
| 3 | `master_karyawan_unggah` | Log setiap unggahan master karyawan (PR-201) | `nama_berkas`, `ukuran_berkas`, `jumlah_baris`, `jumlah_diterima`, `jumlah_ditolak`, `diunggah_oleh` | jumlah ≥ 0 |
| 4 | `master_karyawan_unggah_gagal` | Baris gagal per unggahan + alasan | `unggah_id`→`master_karyawan_unggah`, `nomor_baris`, `alasan`, `data` jsonb | FK `on delete cascade`; idx (`unggah_id`,`nomor_baris`) |
| 5 | `master_karyawan` | **Master karyawan resmi** (rujukan utama NAMA/DIVISI/DEPARTEMEN) | `id_karyawan` (unik), `nama`, `unit_usaha`, `divisi`, `departemen`, `bagian`, `jabatan`, `role`, `groupings`, `status_karyawan`, `aktif` (generated), `peran_ci`, `peran_ci_override`, `peran_ci_alasan`, `unggah_id` | `id_karyawan` unik; override peran wajib alasan; panjang nama 1–255; idx cakupan/nama/aktif/peran_ci |
| 6 | `master_kpi` | 16 KODE KPI + bobot, target, formula (Lampiran A.1/A.2) | `kode` (unik), `peran`, `bobot`, `target_default`, `satuan`, `metode_pengukuran`, `aturan`, `formula`, `formula_jenis`, `ber_cap`, `urutan` (unik) | `bobot` (0,1]; `target_default` > 0; kesesuaian `formula_jenis`↔`ber_cap`; kode `^[A-Z0-9]+-[0-9]+$` |
| 7 | `pengguna_aplikasi` | Akun aplikasi (1 per karyawan) | `id_karyawan`→`master_karyawan`, `pin_hash`, `aktif` | unik `id_karyawan`; FK `on delete restrict` |
| 8 | `pengguna_peran` | Peran aplikasi + cakupan data | `id_karyawan`, `peran`, `semua_departemen`, `cakupan_divisi[]`, `cakupan_departemen[]`, `aktif` | unik (`id_karyawan`,`peran`); cakupan wajib terisi kecuali peran `KARYAWAN`/`ADMINISTRATOR` |
| 9 | `sesi_pengguna` | Sesi login (token ter-hash) | `token_hash` (unik), `dibuat_pada`, `kedaluwarsa_pada`, `dicabut_pada`, `ip`, `user_agent` | `kedaluwarsa_pada` > `dibuat_pada`; idx (`id_karyawan`,`kedaluwarsa_pada`) |
| 10 | `audit_trail` | Jejak audit **append-only** | `id` bigserial, `waktu`, `pelaku_*`, `modul`, `entitas`, `entitas_id`, `aksi`, `nilai_sebelum`, `nilai_sesudah`, `alasan`, `ip`, `user_agent` | 4 index; trigger `trg_audit_trail_append_only` menolak UPDATE/DELETE |
| 11 | `pengaturan_sistem` | Parameter sistem (kunci–nilai JSON) | `kunci` (PK), `nilai` jsonb, `keterangan`, `diperbarui_oleh` | format kunci `^[a-z0-9]+(\.[a-z0-9_]+)+$` |

**Fungsi & trigger `[TERPASANG]`**

| Objek | Jenis | Fungsi |
|---|---|---|
| `set_diperbarui_pada()` | fungsi trigger | mengisi `diperbarui_pada = now()` pada `master_karyawan`, `master_kpi`, `pengaturan_sistem`, `pengguna_aplikasi` |
| `tolak_perubahan_audit()` | fungsi trigger | menolak `UPDATE`/`DELETE` pada `audit_trail` (SQLSTATE `42501`) |
| `periksa_total_bobot_kpi()` | fungsi constraint trigger | memastikan Σ `bobot` per `PERAN` (baris `aktif`) = **1,00**; dievaluasi saat COMMIT (`deferrable initially deferred`) |
| `trg_audit_trail_append_only` | trigger | memanggil `tolak_perubahan_audit()` |
| `trg_master_kpi_total_bobot` | constraint trigger | memanggil `periksa_total_bobot_kpi()` |
| `trg_master_karyawan_diperbarui`, `trg_master_kpi_diperbarui`, `trg_pengaturan_sistem_diperbarui`, `trg_pengguna_aplikasi_diperbarui` | trigger | memanggil `set_diperbarui_pada()` |

### 2.3 Relasi antar tabel (G1)
```
master_karyawan_unggah 1───N master_karyawan_unggah_gagal   (FK cascade)
master_karyawan_unggah 1───N master_karyawan                (FK set null)
master_karyawan        1───0..1 pengguna_aplikasi           (FK restrict)
master_karyawan        1───N pengguna_peran                 (FK cascade)
master_karyawan        1───N sesi_pengguna                  (FK cascade)
audit_trail            —   (tanpa FK; entitas polimorfik via entitas + entitas_id)
master_unit_usaha / master_departemen — referensi teks bebas (tidak di-FK agar unggah master tidak gagal bila referensi belum lengkap)
```
Nilai terverifikasi setelah migrasi G1 (`00`…`08`): **11 tabel**, **11 RLS aktif**, **0 policy**, **5 foreign key**, **6 trigger**, **3 fungsi**, **16 baris `master_kpi`**, **13 baris `pengaturan_sistem`**, **1 bucket**. (Skema G2 lihat §2.5.)

### 2.4 Tabel rencana

**Tidak ada tabel rencana tersisa** — seluruh gelombang G1–G5 sudah terpasang di database (lihat §2.2, §2.5, §2.6, §2.7, §2.8).

### 2.5 Tabel G2 `[TERPASANG-SKEMA]` — 12 tabel (migrasi `09`…`14`)

| # | Tabel | Fungsi | Kolom kunci | Constraint penting |
|---|---|---|---|---|
| 12 | `master_kriteria_gugur` | 5 kriteria gugur (4 aktif, 1 nonaktif) | `kode` (PK), `urutan` (unik), `nama`, `aktif` | — |
| 13 | `master_kriteria_skor` | 3 aspek skoring ideation | `kode` (PK), `urutan` (unik), `nama`, `bobot` | `bobot` (0,1] |
| 14 | `ide_nomor_urut` | Penghitung nomor urut IDEA CODE | PK (`tahun`,`kode_dept`), `urut_terakhir` | tahun 2020–2100, urut ≥ 0 |
| 15 | `ide` | Ide terkirim (IDEA CODE unik) | `idea_code` (unik), `tahun_siklus`, `nik`→master, `judul`, `kategori_project`, `status`, `gagal`, `antrean_sejak`, `tgl_mulai`, `tgl_selesai`, `nama_tim` | `idea_code ~ ^ID-\d{4}-[A-Z0-9]{2,6}-\d{2,}$`; `status='ANTRIAN'` ⇒ `antrean_sejak` wajib; `tgl_selesai ≥ tgl_mulai`; biaya ≥ 0 |
| 16 | `ide_target` | Target QCDSMPEI per ide | `ide_id`, `aspek` (enum `aspek_qcdsmpei`), `target` | unik (`ide_id`,`aspek`) |
| 17 | `ide_draft` | Draft form per NIK (pra-IDEA CODE) | `nik` (unik), `langkah` 1–4, `data` jsonb | 1 draft per NIK |
| 18 | `ide_dokumentasi` | Metadata lampiran di bucket | `ide_id`, `path_storage` (unik), `nama_berkas`, `ukuran_byte`, `tipe_mime` | ukuran ≤ 5.242.880 B; tipe gambar/pdf saja |
| 19 | `ide_penilaian` | Penilaian ide — 1 baris per ide (BR-308) | `ide_id` (unik), `hasil_tahap_1`, `skor_problem_definition`/`skor_impact_scope`/`skor_roi` (1–5), `nilai` (0–100), `status_rekomendasi`, `reviewer_id`, `reviewer_nama` | `GUGUR` ⇒ skor & nilai `null`; `LOLOS` ⇒ semuanya terisi |
| 20 | `ide_penilaian_gate` | Jawaban tiap kriteria gugur | `penilaian_id`, `kriteria_kode`→`master_kriteria_gugur`, `jawaban` bool, `catatan` | unik (`penilaian_id`,`kriteria_kode`) |
| 21 | `ide_riwayat_status` | Riwayat status tindak lanjut (append-only) | `ide_id`, `dari`, `ke`, `catatan`, `oleh_*`, `kendala` | `ke='DITUNDA'` ⇒ `kendala` wajib; status berubah ⇒ `catatan` wajib; trigger append-only |
| 22 | `ide_tim` | Susunan tim proyek | `ide_id`, `peran_tim`, `nik`→master, `nama`, `departemen` | unik (`ide_id`,`peran_tim`,`nik`); 1 SPONSOR / 1 ADVOCATE / 1 KETUA per ide (3 unique index parsial); ANGGOTA ≤ 20, AHLI PENDUKUNG ≤ 10 (trigger) |
| 23 | `ide_lessons_learned` | Lesson Learned ide DITUTUP | `ide_id` (unik), `penyebab`, `uraian_kejadian`, `pelajaran`, `rekomendasi`, `link_dokumen` | `penyebab` enum; isi wajib tidak kosong |

**Tambahan kolom:** `master_departemen.kode_dept` (kode singkat departemen untuk IDEA CODE, mis. `DRP` → `ID-2026-DRP-07`).

**Enum & fungsi baru G2**

| Objek | Isi |
|---|---|
| `aspek_qcdsmpei` | `QUALITY`, `COST`, `DELIVERY`, `SAFETY`, `MORALE`, `PRODUCTIVITY`, `ENVIRONMENT`, `IMAGE` |
| `status_tindak_lanjut` | `ANTRIAN`, `PERSIAPAN_PERSETUJUAN`, `DIJALANKAN`, `SELESAI`, `DITUNDA`, `DITUTUP` |
| `rekomendasi_ide` | `DIREKOMENDASIKAN`, `PERLU_REVISI_PEMATANGAN`, `TIDAK_DIREKOMENDASIKAN` |
| `hasil_gate` | `LOLOS`, `GUGUR` |
| `peran_tim` | `CI_SPONSOR`, `CI_ADVOCATE`, `KETUA`, `ANGGOTA`, `AHLI_PENDUKUNG` |
| `kendala_tunda` | `ANGGARAN`, `MATERIAL_SPAREPART`, `ORANG_SDM`, `BUTUH_DEPT_LAIN`, `LAINNYA` |
| `penyebab_penutupan` | `TEKNIS_TIDAK_MEMUNGKINKAN`, `BIAYA_ANGGARAN`, `SDM_WAKTU`, `PRIORITAS_BERUBAH`, `DITOLAK_PANELIS_PIMPINAN`, `LAINNYA` |
| `buat_idea_code(tahun, kode_dept)` | menghasilkan `ID-<tahun>-<kode>-<urut>` secara atomik lewat `ide_nomor_urut` (BR-303) |
| `tolak_ubah_log()` | trigger penjaga append-only untuk tabel log (`ide_riwayat_status`; dipakai ulang `buku_poin` pada G4) |
| `periksa_batas_tim()` | trigger batas ANGGOTA 20 / AHLI PENDUKUNG 10 (BR-316) |

**Hasil verifikasi G2** (`docs/sql/verify_g2.sql`): 23 tabel · RLS 23/23 · 0 policy · 16 FK · kriteria gugur 5 baris (4 aktif + `PLAGIAT_DUPLIKASI_ILEGAL` nonaktif) · kriteria skor 0,30/0,30/0,40 · 10 enum · 6 fungsi · hak `anon` 0 · `service_role` 161.

### 2.6 Tabel G3 `[TERPASANG-SKEMA]` — 15 tabel (migrasi `15`…`22`)

| # | Tabel | Fungsi | Kolom kunci | Constraint penting |
|---|---|---|---|---|
| 24 | `master_kriteria_charter` | 5 pilar penilaian charter (BR-403) | `kode` (PK), `urutan` (unik), `nama`, `bobot`, `panduan` jsonb | `bobot` (0,1]; **Σ bobot aktif = 1,00** (deferred trigger) |
| 25 | `master_kriteria_akhir` | Item penilaian akhir SS / QCC-QCP (BR-406) | `kode` (unik), `kelompok`, `tahap`, `urutan` (unik per kelompok), `nama`, `bobot` | `tahap` QCC_QCP ∈ `DEFINE…CONTROL`; Σ bobot per kelompok = 1,00; **0 baris** (lihat catatan data) |
| 26 | `pelatihan` | Pelaksanaan pelatihan CI (PR-203) | `judul`+`tanggal` (unik), `nama_trainer`, `status`, `dibuat_oleh` | judul 1–255; status `RENCANA`/`TERLAKSANA`/`DIBATALKAN` |
| 27 | `pelatihan_peserta` | Kehadiran, post-test, umpan balik | `pelatihan_id`, `nik`→master, `nama`, `kehadiran`, `nilai_post_test`, `umpan_balik` | unik (`pelatihan_id`,`nik`); post-test 0–100; umpan 1–5 |
| 28 | `charter` | Project Charter (1 per ide) | `ide_id` (unik), `business_case`, `peluang_masalah`, `goal_statement`, `project_scope`, `target_selesai`, `target_mulai`, `milestone`, `link_presentasi`, `versi` | isi wajib tidak kosong; `target_selesai ≥ target_mulai` |
| 29 | `sesi_penilaian` | Sesi bertoken charter / penilaian akhir | `ide_id`, `jenis`, `tanggal`, `jam`, `lokasi`, `token` (unik), `status`, `dijadwalkan_oleh` | status ↔ `dibuka_pada`/`ditutup_pada` konsisten; token 8–128 |
| 30 | `sesi_panelis` | Panelis per sesi + kehadiran & TTD | `sesi_id`, `nik`→master, `nama`, `hadir`, `tanda_tangan_path` | unik (`sesi_id`,`nik`) |
| 31 | `nilai_panelis` | Skor panelis per kriteria per sesi | `sesi_id`, `sesi_panelis_id`, `kriteria_kode`, `skor` 1–5, `nilai` | unik (sesi, panelis, kriteria); `kriteria_kode` polimorfik (charter/akhir) |
| 32 | `charter_presentasi` | Hasil presentasi ke-n + keputusan | `ide_id`, `sesi_id`, `presentasi_ke`, `total_skor`, `status_skor`, `keputusan`, `catatan` | unik (`ide_id`,`presentasi_ke`); `status_skor` wajib konsisten dengan ambang 85/70/50 |
| 33 | `berita_acara` | Berita acara per sesi (BR-410) | `sesi_id` (unik), `ide_id`, `nomor` (unik), `hasil`, `path_storage` | `hasil` tidak kosong |
| 34 | `penilaian_akhir` | Nilai akhir konsensus + band poin | `ide_id` (unik), `sesi_id`, `kelompok`, `nilai_akhir`, `band_poin`, `ditetapkan_oleh` | `band_poin` konsisten (>84,9 / 70–84,9 / <70); `kelompok` harus cocok `ide.kategori_project` (trigger) |
| 35 | `penilaian_akhir_item` | Rincian nilai per item kriteria | `penilaian_akhir_id`, `kriteria_kode`, `nilai_item` | unik (penilaian, kriteria); nilai 0–100 |
| 36 | `laporan_hasil` | Laporan hasil & saving (1 per ide) | `ide_id` (unik), `status`, `nomor_sop`, `tanpa_saving`, `biaya_implementasi`, `biaya_rutin_tahun1`, `gross_klaim`, `net_klaim`, `gross_terverifikasi`, `net_terverifikasi`, `jenis_saving`, verifikator | `net = gross − biaya` (ditegakkan); `KOREKSI` wajib `catatan_verifikasi`; verifikasi wajib verifikator + tanggal; status ≠ DRAF wajib `nomor_sop` |
| 37 | `saving_komponen` | Komponen saving per laporan | `laporan_id`, `no`, `komponen`, `dasar_perhitungan`, `link_data`, `klaim`, `nilai_terverifikasi`, `jenis` | unik (`laporan_id`,`no`); `jenis` wajib bila ada nilai terverifikasi |
| 38 | `realisasi_target` | Realisasi target QCDSMPEI | `laporan_id`, `aspek`, `target`, `sebelum`, `sesudah`, `capaian` | unik (`laporan_id`,`aspek`) |

**Enum & fungsi baru G3**

| Objek | Isi |
|---|---|
| `kelompok_kriteria` | `SS`, `QCC_QCP` |
| `status_skor_charter` | `APPROVED_HIGH_POTENTIAL`, `APPROVED_STANDARD`, `REVISED`, `REJECTED_DROP` |
| `keputusan_presentasi` | `DIJADWALKAN`, `DISETUJUI`, `REVISI`, `DITOLAK` |
| `jenis_sesi` | `PRESENTASI_CHARTER`, `PENILAIAN_AKHIR` |
| `status_sesi` | `TERJADWAL`, `DIBUKA`, `DITUTUP` |
| `band_poin` | `DASAR`, `TENGAH`, `TERTINGGI` |
| `status_laporan` | `DRAF`, `DIKIRIM`, `TERVERIFIKASI`, `KOREKSI` |
| `jenis_saving_komponen` | `HARD`, `SOFT` |
| `jenis_saving_total` | `NON_FINANSIAL`, `HARD`, `SOFT`, `CAMPURAN` |
| `capaian_target` | `TERCAPAI`, `SEBAGIAN`, `BELUM` |
| `status_pelatihan` | `RENCANA`, `TERLAKSANA`, `DIBATALKAN` |
| `periksa_total_bobot_kriteria()` | deferred constraint trigger: Σ bobot kriteria charter = 1,00 dan Σ bobot kriteria akhir per kelompok = 1,00 |
| `periksa_kelompok_penilaian_akhir()` | trigger: `kelompok` penilaian akhir harus sesuai `ide.kategori_project` (SS → `SS`, QCC/QCP → `QCC_QCP`) |

**Catatan data G3:**
- `master_kriteria_akhir` sengaja **kosong** — nama item (SS 9, QCC/QCP 11) beserta bobot & panduan dimuat dari berkas E-SANTAN (`KRITERIA AKHIR SS`, `KRITERIA AKHIR QCC-QCP`, Lampiran C) atau diisi Komite lewat PR-105 (FR-SET-004). FRD tidak mengarang item/bobot.
- Skor panelis untuk **charter maupun penilaian akhir** disimpan di `nilai_panelis` (satu tabel, dibedakan oleh `sesi_penilaian.jenis`) — tidak ada tabel `charter_penilaian` terpisah.
- `pengaturan_sistem` bertambah 3 kunci: `charter.ambang_high_potential` 85, `charter.ambang_standard` 70, `charter.ambang_revised` 50 (BR-404).

**Hasil verifikasi G3** (`docs/sql/verify_g3.sql`): 38 tabel · RLS 38/38 · 0 policy · 34 FK · kriteria charter 5 baris (Σ bobot 1,00) · kriteria akhir 0 baris · 21 enum · 8 fungsi · 18 trigger · `pengaturan_sistem` 16 · hak `anon` 0 · `service_role` 266.

### 2.7 Tabel G4 `[TERPASANG-SKEMA]` — 6 tabel + 1 view (migrasi `23`…`28`)

| # | Tabel / View | Fungsi | Kolom kunci | Constraint penting |
|---|---|---|---|---|
| 39 | `standar_poin` | Parameter poin (kunci → JSON) | `kunci` (PK), `nilai` jsonb, `keterangan` | 9 kunci default BR-603/604/605/408; perubahan tidak retroaktif (BR-608) |
| 40 | `buku_poin` | Buku besar poin **append-only** | `id`, `tanggal`, `nik`→master, `nama`, `dept`, `jenis`, `sumber`, `kategori`, `peran`, `poin`, `keterangan`, `dicatat_oleh`, `tahap`, `ide_id`, `tahun_siklus`, `id_mutasi_asal` | `poin` ≠ 0 dan \|poin\| ≤ 10.000; `KOREKSI` wajib `keterangan`; trigger `trg_buku_poin_append_only` (SQLSTATE `42501`) |
| 41 | `katalog_hadiah` | Katalog hadiah (BR-610) | `kode` (unik), `nama`, `poin`, `stok`, `batas_per_orang_tahun`, `link_foto`, `aktif` | `poin` > 0; `stok` ≥ 0; batas ≥ 0 |
| 42 | `penukaran_hadiah` | Penukaran hadiah (BR-609) | `nomor` (unik), `tanggal_aju`, `nik`→master, `hadiah_id`→katalog (restrict), `poin`, `status`, `diproses_oleh`, `tanggal_proses`, `catatan`, `tahun_siklus` | status ↔ kolom proses konsisten; `DIBATALKAN` wajib `catatan` |
| 43 | `dokumen` | Dokumen & template (F-14) | `judul`, `kategori`, `untuk`, `link`, `jenis`, `keterangan`, `tampil_di_form`, `aktif`, `dibuat_oleh` | judul 1–255; link 1–2000 |
| 44 | `notifikasi` | Notifikasi "perlu tindakan" (F-19) | `jenis`, `ide_id`, `untuk_peran`, `untuk_id_karyawan`, `pesan`, `dibaca_pada` | penerima wajib salah satu (peran atau id); pesan 1–500 |
| — | `v_saldo_poin` (view) | Saldo poin per karyawan | `nik`, `nama`, `total_masuk`, `total_terpakai`, `total_ditahan`, `saldo` | `saldo = Σ buku_poin − Σ DISERAHKAN − Σ (DIAJUKAN + SIAP_DIAMBIL)`; hanya `service_role` |

**Enum baru G4**

| Enum | Nilai |
|---|---|
| `jenis_mutasi_poin` | `MASUK`, `KOREKSI` |
| `tahap_poin` | `IDE`, `CHARTER`, `GAGAL`, `HASIL` |
| `status_penukaran` | `DIAJUKAN`, `SIAP_DIAMBIL`, `DISERAHKAN`, `DIBATALKAN` |
| `kategori_dokumen` | `MATERI`, `TEMPLATE`, `PANDUAN`, `REFERENSI_PROJECT` |
| `untuk_dokumen` | `SEMUA`, `KARYAWAN`, `PIC`, `KOMITE` |
| `jenis_perlu_tindakan` | `JADWALKAN_PRESENTASI_CHARTER`, `JADWALKAN_PENILAIAN_AKHIR`, `PROYEK_ANTREAN`, `LAPORAN_BELUM_DIKIRIM`, `VERIFIKASI_MENUNGGU` |

**Nilai seed `standar_poin` (BR-603/604/605/408)**

| Kunci | Nilai |
|---|---|
| `poin_tim.SS` · `QCC` · `QCP` | `[10,20,30]` · `[100,150,200]` · `[150,200,250]` (dasar / tengah / tertinggi) |
| `poin_orang.SS` | `{"IDE":1,"TOLAK":0,"SETUJU":0,"GAGAL":1}` |
| `poin_orang.QCC` · `QCP` | `{"IDE":1,"TOLAK":1,"SETUJU":2,"GAGAL":2}` |
| `bobot_peran` | `{"KETUA":3,"ANGGOTA":2,"AHLI_PENDUKUNG":1,"CI_SPONSOR":1,"CI_ADVOCATE":0}` |
| `band_skor.ambang_tengah` · `ambang_tinggi` | 70 · 84,9 |

**Catatan G4:**
- Kuota ide berpoin tetap di `pengaturan_sistem.poin.kuota_ide_per_orang_per_tahun` — tidak diduplikasi di `standar_poin`.
- Poin **ditahan** (`DIAJUKAN`/`SIAP_DIAMBIL`) dan **dipotong** (`DISERAHKAN`) tidak ditulis ke `buku_poin`; keduanya dibaca dari `penukaran_hadiah` sehingga `buku_poin` murni perolehan/koreksi (BR-601, BR-609) dan saldo dihitung view `v_saldo_poin`.

**Hasil verifikasi G4** (`docs/sql/verify_g4.sql`): 44 tabel · 1 view · RLS 44/44 · 0 policy · 40 FK · 27 enum · 22 trigger · 9 parameter `standar_poin` · hak `anon` 0 · `service_role` 315.

### 2.8 Tabel G5 `[TERPASANG-SKEMA]` — 5 tabel (migrasi `29`…`32`)

| # | Tabel | Fungsi | Kolom kunci | Constraint penting |
|---|---|---|---|---|
| 45 | `rekap_proses` | Header proses rekap per tahun siklus | `tahun_siklus`, `status`, `jumlah_karyawan`, `jumlah_baris`, `checksum`, `dihitung_oleh`, `difinalkan_*` | `FINAL` wajib `difinalkan_oleh` + `difinalkan_pada`; **partial unique**: maksimal 1 rekap `FINAL` per tahun |
| 46 | `rekap_baris` | Rekap internal 19 kolom (Lampiran B.1) | `rekap_id`, `urutan`, `nik`, `nama_lengkap`, `unit_usaha`, `divisi`, `departemen`, `peran`, `definisi_peran`, `kode_kpi`, `indikator_penilaian`, `definisi`, `metode_pengukuran`, `nilai`, `bobot`, `target`, `uom`, `score`, `formula_score`, `total_nilai`, `status_internal` (generated), `data_pendukung` | unik (`rekap_id`,`nik`,`kode_kpi`); `nilai NULL` ⇒ `score = 0` (BR-703); `target` > 0; `score`/`total_nilai` 0–10 |
| 47 | `ekspor_log` | Log ekspor & kirim (FR-REK-006) | `rekap_id`, `tahun_siklus`, `mode`, `nama_berkas`, `jumlah_baris`, `checksum`, `filter` jsonb, `oleh`, `pada` | jumlah ≥ 0 |
| 48 | `kirim_pojs_batch` | Batch kirim per Unit Usaha (Go-Live) | `tahun_siklus`, `unit_usaha`, `versi`, `checksum`, `status`, `jumlah_baris`, `percobaan`, `dikirim_*`, `status_diperbarui_*`, `catatan` | **unik** (`tahun_siklus`,`unit_usaha`,`versi`) = idempotensi; status ≠ `BELUM_DIKIRIM` wajib `dikirim_oleh` + `dikirim_pada` |
| 49 | `kirim_pojs_baris` | Isi payload batch (16 kolom, tanpa kolom internal) | `batch_id`, `rekap_baris_id`, `urutan`, `nik`, `nama`, `kode_kpi`, `nilai`, `bobot`, `target`, `score`, `data_pendukung` | unik (`batch_id`,`nik`,`kode_kpi`); `target` > 0; `score` 0–10 |

**Enum baru G5**

| Enum | Nilai |
|---|---|
| `status_rekap` | `DRAF`, `FINAL` |
| `status_kirim_pojs` | `BELUM_DIKIRIM`, `TERKIRIM`, `DIVERIFIKASI`, `REVISI`, `DITOLAK` |
| `mode_ekspor` | `UNDUH_EXCEL`, `KIRIM_OTOMATIS` |

**Catatan G5:**
- `rekap_baris.status_internal` adalah **kolom generated** (D-06): `NILAI LEBIH DARI 70%` bila `total_nilai ≥ 0,7`, selain itu `NILAI KURANG DARI 70%`; tidak pernah diekspor (BR-705).
- Kolom internal `status_internal`, `total_nilai`, `metode_pengukuran`, `uom`, `formula_score` **tidak dikirim** ke POJS; `FINAL SCORE` juga tidak (dihitung POJS) — BR-705.
- Idempotensi kirim dijaga unique index (`tahun_siklus`, `unit_usaha`, `versi`) → kirim ulang versi sama tidak menambah baris (UAT-20).
- Tidak ada seed data rekap/kirim (BR-805) — angka dihitung server saat eksekusi rekap.

**Hasil verifikasi G5** (`docs/sql/verify_g5.sql`): 49 tabel · RLS 49/49 · 0 policy · 46 FK · 30 enum · 22 trigger · 4 unique index kunci · 2 kolom generated (`master_karyawan.aktif`, `rekap_baris.status_internal`) · hak `anon` 0 · `service_role` 350.

---

## 3. Functional Requirements per Modul

### 3.1 Autentikasi & Sesi (PR-101 · BR-101, BR-106, BR-809 · D-08)

**FR-AUTH-001 — Login Fase Demo** `[TERPASANG]`
- **Input:** `id_karyawan`, `pin` (4 digit terakhir NIK).
- **Langkah server:**
  1. Cari `master_karyawan` berdasarkan `id_karyawan`. Tidak ada → tolak `E-AUTH-001`.
  2. `aktif = false` → tolak `E-AUTH-002`.
  3. Bila `pengguna_aplikasi.pin_hash` terisi → verifikasi terhadap hash; bila kosong → bandingkan `pin` dengan 4 karakter terakhir `id_karyawan`. Tidak cocok → tolak `E-AUTH-003`.
  4. Buat token acak 32 byte (base64url); simpan `sha256(token)` di `sesi_pengguna.token_hash`, `kedaluwarsa_pada = now() + interval '8 hours'`, isi `ip`, `user_agent`.
  5. Set cookie `santan_sesi` (`HttpOnly; Secure; SameSite=Lax`).
  6. Bila `pengguna_aplikasi` belum ada → buat baris `aktif = true`.
  7. Tulis `audit_trail` modul `AUTH`, aksi `MASUK` (atau `GAGAL_MASUK` + alasan).

**FR-AUTH-002 — Validasi sesi pada setiap permintaan**
- Ambil cookie → `sha256` → cari `sesi_pengguna` dengan `token_hash = …` dan `dicabut_pada is null` dan `kedaluwarsa_pada > now()`.
- Tidak valid → HTTP 401 `E-AUTH-004`. Valid → muat peran & cakupan (FR-RBAC-002) sebelum memproses aksi.

**FR-AUTH-003 — Logout**
- Set `sesi_pengguna.dicabut_pada = now()`, hapus cookie, tulis audit `AUTH`/`KELUAR`.

**FR-AUTH-004 — Masa berlaku sesi**
- Default **8 jam** sejak dibuat. Perpanjangan geser (sliding) maksimum 12 jam sejak dibuat; setelah itu wajib login ulang.

**FR-AUTH-005 — Akun aplikasi**
- Baris `pengguna_aplikasi` = registry akun; dibuat otomatis saat login pertama yang berhasil (FR-AUTH-001 langkah 6) dan dapat dinonaktifkan Administrator (`aktif = false` → tolak login `E-AUTH-002`).

**FR-AUTH-006 — Go-Live: OTP** `[RENCANA-GO-LIVE]`
- Login internal diganti OTP Telegram/Email PA; `sesi_pengguna` tetap dipakai sebagai sesi aplikasi setelah OTP terverifikasi.

### 3.2 RBAC & Cakupan Data (PR-102, PR-103 · BR-102…BR-106)

**FR-RBAC-001 — Matriks izin peran aplikasi**

| Peran | Izin inti |
|---|---|
| `KARYAWAN` | buat ide; lihat ide & poin sendiri; tukar hadiah; unduh dokumen publik |
| `PIC_DEPARTEMEN` | nilai ide + kelola tindak lanjut pada cakupan departemennya |
| `CI_ADVOCATE` | izin PIC + kelola tim, charter, laporan hasil |
| `PANELIS` | memberi skor pada sesi penilaian yang ditugaskan |
| `KOMITE` | aksi Komite (BR-105), cakupan semua departemen |
| `FINANCE` | verifikasi komponen saving |
| `ADMINISTRATOR` | master karyawan, pengaturan sistem, ekspor/kirim POJS |

**FR-RBAC-002 — Perhitungan cakupan**
- `pengguna_peran.semua_departemen = true` → cakupan seluruh departemen (Komite, Administrator).
- Selain itu: cakupan = gabungan `cakupan_departemen[]` dan seluruh departemen pada `cakupan_divisi[]`.
- Level organisasi mengikuti `Role` + `Groupings` master karyawan (BR-102): Director (per Group) → GM (per Unit) → Divisi → Departemen → Bagian → di bawah Bagian (diri sendiri + rantai approval).
- Bila pengguna tidak memiliki baris `pengguna_peran` aktif apa pun → hanya boleh mengakses data miliknya sendiri (BR-104).

**FR-RBAC-003 — Pemeriksaan otorisasi**
- Setiap aksi server memanggil `izinkan(pengguna, aksi, entitas)` → mencocokkan peran (FR-RBAC-001) dan cakupan (FR-RBAC-002). Gagal → HTTP 403 `E-RBAC-001`.
- Tidak ada pemeriksaan wewenang yang hanya dilakukan di klien (BR-106).

**FR-RBAC-004 — Pemisahan Komite vs Finance**
- Aksi `verifikasi_saving` boleh untuk `KOMITE` dan `FINANCE`; aksi Komite lain (nilai akhir, standar poin, katalog hadiah, koreksi poin, jadwal sesi) hanya `KOMITE` (BR-105).

**FR-RBAC-005 — Pengelolaan peran**
- `ADMINISTRATOR` dapat menambah/mengubah/menonaktifkan `pengguna_peran` (peran, `semua_departemen`, `cakupan_divisi[]`, `cakupan_departemen[]`); setiap perubahan menulis audit modul `AKSES` aksi `UBAH_PERAN` dengan `nilai_sebelum`/`nilai_sesudah`.

### 3.3 Audit Trail (PR-104 · BR-803, BR-804, NFR-04)

**FR-AUDIT-001 — Penulisan audit dalam transaksi yang sama**
- Setiap aksi bisnis memanggil `catatAudit({ pelaku, modul, entitas, entitas_id, aksi, nilai_sebelum, nilai_sesudah, alasan })` **dalam transaksi yang sama** dengan perubahan data; gagal audit ⇒ gagal aksi (tidak ada perubahan tanpa jejak).
- `nilai_sebelum`/`nilai_sesudah` hanya memuat kolom yang berubah.

**FR-AUDIT-002 — Kekekalan (immutability)**
- Tidak ada endpoint `UPDATE`/`DELETE` untuk `audit_trail`. Trigger `trg_audit_trail_append_only` menolak perubahan bahkan untuk `service_role` (SQLSTATE `42501`).

**FR-AUDIT-003 — Tampilan & ekspor**
- Daftar audit dengan filter: `modul`, `entitas`, `entitas_id`, `pelaku_id_karyawan`, `aksi`, rentang `waktu`; urut `waktu` menurun; paginasi server-side.
- Ekspor CSV hanya untuk `KOMITE` dan `ADMINISTRATOR`.

**FR-AUDIT-004 — Aksi sistem**
- Proses terjadwal (hitung poin tertinggal G4, rekap G5) menulis `pelaku_id_karyawan = null`, `pelaku_nama = 'SISTEM'`, `pelaku_peran = 'SISTEM'`.

### 3.4 Pengaturan Sistem (PR-105 · BR-801, BR-606, BR-306, BR-706, NFR-09)

**FR-SET-001 — Kunci parameter baku** `[TERPASANG]`

| Kunci | Default | Sumber |
|---|---|---|
| `sla.ide_belum_dinilai_hari` | 7 | BR-801 |
| `sla.antrean_hari` | 30 | BR-801 |
| `sla.laporan_belum_dikirim_hari` | 7 | BR-801 |
| `sla.verifikasi_menunggu_hari` | 0 | BR-801 |
| `aging.antrean_perlu_dibahas_bulan` | 3 | BR-317 |
| `aging.antrean_wajib_diputuskan_bulan` | 6 | BR-317 |
| `poin.kuota_ide_per_orang_per_tahun` | 5 | BR-606 |
| `ideation.ambang_direkomendasikan` | 80 | BR-306 |
| `ideation.ambang_perlu_revisi` | 65 | BR-306 |
| `ideation.ambang_masuk_antrean` | 65 | BR-309 |
| `siklus.awal_bulan` | 1 | D-09 |
| `siklus.cutoff_bulan` | 11 | D-09, BR-706 |
| `lampiran.maks_ukuran_mb` | 5 | BR-301, BR-808 |

**FR-SET-002 — Baca/tulis parameter**
- Baca: seluruh pengguna terautentikasi boleh membaca (nilainya dipakai untuk teks ambang di UI).
- Tulis: hanya `ADMINISTRATOR` dan `KOMITE`. Setiap perubahan → audit modul `PENGATURAN`, aksi `UBAH`, `entitas_id = kunci`, `nilai_sebelum`/`nilai_sesudah`.

**FR-SET-003 — Validasi tipe nilai**
- Nilai harus JSON sesuai tipe yang diharapkan untuk kunci tersebut (angka bulat untuk `*_hari`, `*_bulan`, `*_tahun`; angka untuk ambang; teks/objek untuk lainnya). Nilai tidak sesuai → `E-SET-001`.
- Kunci terlarang (`kunci` tidak sesuai pola `^[a-z0-9]+(\.[a-z0-9_]+)+$`) ditolak di level constraint.

**FR-SET-004 — Kriteria charter & kriteria akhir** `[TERPASANG-SKEMA]`
- Parameter kriteria (bobot %, urutan, panduan skor 1–5) disimpan sebagai data pada gelombang G3 mengikuti pola yang sama (kunci–nilai/objek), sehingga perubahan bobot tidak memerlukan perubahan kode (NFR-09).

### 3.5 Master Karyawan (PR-201 · BR-201…BR-208, D-01, D-07, Lampiran E)

**FR-MK-001 — Template unggah (19 kolom)** `[TERPASANG]`

| # | Kolom (header berkas) | Wajib | Target kolom DB | Aturan |
|---|---|---|---|---|
| 1 | `No` | tidak | – | diabaikan (nomor urut berkas) |
| 2 | `Reg No` | tidak | `reg_no` | teks |
| 3 | `ID Karyawan` | **ya** | `id_karyawan` | trim; 1–64 karakter; **unik** (BR-204) |
| 4 | `Nama` | **ya** | `nama` | trim; 1–255 karakter |
| 5 | `Divisi` | **ya** | `divisi` | trim; 1–128 |
| 6 | `Departement` | **ya** | `departemen` | trim; 1–128 (nama header mengikuti PA) |
| 7 | `Bagian` | tidak | `bagian` | teks |
| 8 | `Jabatan` | tidak | `jabatan` | teks |
| 9 | `Joindate` | tidak | `join_date` | `DD/MM/YYYY` (BR-205) |
| 10 | `No Telegram` | tidak | `no_telegram` | teks |
| 11 | `Corporate Email` | tidak | `corporate_email` | bila terisi harus berformat email |
| 12 | `Reg No AP1` | tidak | `reg_no_ap1` | teks |
| 13 | `Reg No AP2` | tidak | `reg_no_ap2` | teks |
| 14 | `Role` | **ya** | `role` | teks; nilai lazim PA: `Employee`, `Supervisor`, `GM`, `HR Unit`, `HR ICF`, `Director`, `BOD`, `Administrator` |
| 15 | `Groupings` | **ya** | `groupings` | teks; nilai lazim PA: `Operasional`, `Ka./Wa.Ka.Seksi`, `Ka./Wa.Ka.Bagian`, `Ka./Wa.Ka.Dept`, `Ka./Wa.Ka.Div ke atas` |
| 16 | `Status Karyawan` | **ya** | `status_karyawan` | teks; `aktif` = `lower(trim(status)) = 'aktif'` (BR-207) |
| 17 | `Keterangan Status Karyawan` | tidak | `keterangan_status_karyawan` | teks |
| 18 | `Tgl Efektif` | tidak | `tgl_efektif` | `DD/MM/YYYY` (BR-205) |
| 19 | `Unit Usaha` | **ya** | `unit_usaha` | trim; 1–128; **wajib** (D-01) |

- Berkas `.xlsx`/`.csv`; baris pertama **harus** header. Parser memetakan kolom **berdasarkan nama header** (case-insensitive, trim, abaikan kolom tak dikenal), bukan posisi.
- Header wajib yang hilang → permintaan ditolak `E-MK-001` dengan daftar kolom yang hilang.

**FR-MK-002 — Validasi per baris** `[TERPASANG]`

| Kode | Kondisi | Perlakuan |
|---|---|---|
| `E-MK-002` | kolom wajib kosong | baris **ditolak** + nomor baris |
| `E-MK-003` | `ID Karyawan` duplikat **di dalam berkas** | baris duplikat ditolak + nomor baris + baris asal |
| `E-MK-004` | tanggal `Joindate`/`Tgl Efektif` bukan `DD/MM/YYYY` atau tidak valid | baris ditolak |
| `E-MK-005` | `Corporate Email` terisi tetapi format tidak valid | baris ditolak |
| `E-MK-006` | `Unit Usaha` kosong (D-01) | baris ditolak |
| `E-MK-007` | `Status Karyawan` kosong | baris ditolak |
| `E-MK-008` | panjang melebihi batas kolom (`id_karyawan` 64, `nama` 255, `unit_usaha` 128) | baris ditolak |
| `E-MK-012` | `ID KARYAWAN` memuat spasi/karakter tidak sah (kode unik & kredensial login) | baris ditolak |
| `E-MK-013` | `PERAN` bukan nilai `peran_ci` | baris ditolak |
| `E-MK-014` | `KODE` tidak ada di Master KPI atau bukan milik `PERAN` | baris ditolak |
| `E-MK-015` | `ROLE` bukan peran aplikasi yang dikenal | baris ditolak |

- **Satu baris gagal tidak membatalkan baris lain.** Baris valid tetap diproses (upsert).
- `ID Karyawan` duplikat **terhadap database** bukan kesalahan: baris diperlakukan sebagai **update** (FR-MK-004).

**FR-MK-003 — Laporan unggahan & baris gagal** `[TERPASANG]`
- Setiap unggahan membuat satu baris `master_karyawan_unggah` (`nama_berkas`, `ukuran_berkas`, `jumlah_baris`, `jumlah_diterima`, `jumlah_ditolak`, `diunggah_oleh`, `catatan`).
- Setiap baris gagal membuat satu baris `master_karyawan_unggah_gagal` (`unggah_id`, `nomor_baris`, `alasan`, `data` = isi baris asli sebagai JSON).
- Respons API: `{ unggah_id, jumlah_baris, jumlah_diterima, jumlah_ditolak, gagal: [{ nomor_baris, alasan }] }`; daftar gagal dapat diunduh sebagai CSV.
- Audit: modul `MASTER_KARYAWAN`, aksi `UNGGAH`, `entitas_id = unggah_id`, `nilai_sesudah` = ringkasan jumlah.

**FR-MK-004 — Upsert berbasis `ID Karyawan`** `[TERPASANG]`
- `insert … on conflict (id_karyawan) do update` hanya untuk kolom yang nilainya berubah; kolom peran (`peran_ci`, `peran_ci_override`, `peran_ci_alasan`) **tidak pernah** diubah oleh unggahan (hanya lewat FR-MK-011).
- `master_karyawan.unggah_id` diisi unggahan terakhir; `diperbarui_oleh` = pelaku unggah.
- Audit per karyawan: baris baru → aksi `TAMBAH`; ada kolom berubah → aksi `UBAH` dengan `nilai_sebelum`/`nilai_sesudah`; tanpa perubahan → tidak ada baris audit.
- Satu unggahan diproses dalam **satu transaksi**; kegagalan database membatalkan seluruh berkas (`E-MK-010`, rollback).

**FR-MK-005 — Master sebagai rujukan utama (normalisasi)** `[TERPASANG]`
- Nilai `nama`, `divisi`, `departemen` pada seluruh modul wajib merujuk master (BR-206, BR-709); perbandingan dilakukan `trim` + case-insensitive.
- Bila data dari form ide berbeda dari master, sistem memakai nilai master dan menampilkan peringatan normalisasi.

**FR-MK-006 — Status aktif/nonaktif** `[TERPASANG]`
- `aktif` adalah kolom *generated*: `lower(btrim(status_karyawan)) = 'aktif'` (BR-207).
- Karyawan nonaktif tetap tersimpan dan dapat dilihat (dengan filter), tetapi tidak dihitung pada rekap (G5) dan tidak dapat login (FR-AUTH-001).

**FR-MK-007 — Daftar & pencarian karyawan** `[TERPASANG]`
- Pencarian: `nama` (ILIKE, memanfaatkan index `lower(nama)`) dan `id_karyawan` (persis/awalan).
- Filter: `unit_usaha`, `divisi`, `departemen`, `aktif`, `peran_ci`; urut `nama`; paginasi 50 baris (maksimum 200 per permintaan).
- Wajib lolos target NFR-01 (< 3 detik untuk ≥ 10.000 karyawan).

**FR-MK-008 — Penelusuran perubahan**
- Riwayat per karyawan ditampilkan dari `audit_trail` dengan filter `entitas = 'ID_KARYAWAN'`, `entitas_id = <id_karyawan>`, urut `waktu` menurun.

**FR-MK-009 — Saran `Unit Usaha` (D-01)**
- Dari `master_departemen` berdasarkan pasangan (`divisi`, `departemen`) → daftar `unit_usaha` kandidat.
- Bila tepat satu kandidat → ditampilkan sebagai **saran** yang wajib dikonfirmasi Administrator sebelum disimpan; nol/lebih dari satu kandidat → Administrator memilih/mengisi manual.
- Saran tidak pernah menimpa nilai `Unit Usaha` yang sudah eksplisit di berkas.

**FR-MK-010 — Nonaktifkan & hapus** `[TERPASANG]`
- Tidak ada penghapusan otomatis. Administrator dapat menjalankan `NONAKTIFKAN` (mengubah `status_karyawan`) atau `HAPUS_PERMANEN` dengan **konfirmasi dua tahap** dan alasan wajib (BR-208, BR-804).
- `HAPUS_PERMANEN` hanya berhasil bila tidak ada referensi transaksi (FK `on delete restrict` pada `pengguna_aplikasi`); selain itu ditolak `E-MK-011`.

**FR-MK-011 — Penetapan `PERAN` CI (D-02)** `[TERPASANG]`
- Kolom `peran_ci` (enum `peran_ci`), `peran_ci_override`, `peran_ci_alasan`, `peran_ci_ditetapkan_pada`, `peran_ci_ditetapkan_oleh` tersedia sejak G1.
- **Mesin aturan** (dijalankan pada G5 saat rekap) menetapkan `peran_ci` dari: penugasan CI Advocate, kepemilikan tim proyek, kepemilikan KPI/pelatihan, `Role`+`Groupings` — hanya untuk baris dengan `peran_ci_override = false`.
- **Override**: Administrator menetapkan `peran_ci` + `peran_ci_override = true` + `peran_ci_alasan` (wajib, ditegakkan constraint) → nilai tidak ditimpa mesin aturan; audit modul `MASTER_KARYAWAN` aksi `OVERRIDE_PERAN`.
- Membatalkan override: aksi `LEPAS_OVERRIDE` (`peran_ci_override = false`) + audit; nilai akan dihitung ulang pada eksekusi mesin berikutnya.

**FR-MK-012 — Hak akses modul master karyawan**
- `UNGGAH`, `OVERRIDE_PERAN`, `NONAKTIFKAN`, `HAPUS_PERMANEN` → hanya `ADMINISTRATOR`.
- Daftar/detail/riwayat → `ADMINISTRATOR` dan `KOMITE` (semua departemen) serta atasan sesuai cakupan (baca saja, PR-103).

**FR-MK-013 — Sinkronisasi master karyawan dari PA** `[RENCANA-GO-LIVE]` (PR-804)
- Sinkronisasi otomatis/terjadwal (atau unggah berkala) dengan **kunci `id_karyawan`** → **upsert** memakai kolom dan validasi yang sama dengan FR-MK-001/FR-MK-002 (termasuk `Unit Usaha` wajib, D-01).
- Tidak pernah menghapus karyawan/transaksi; karyawan yang hilang dari berkas sumber ditandai lewat `status_karyawan` (bukan dihapus) dan tetap tersimpan (BR-208, BR-804).
- Setiap sinkronisasi menulis satu baris `master_karyawan_unggah` (`nama_berkas = 'sinkronisasi-pa'`) + audit modul `MASTER_KARYAWAN` aksi `SINKRON_PA`.

### 3.6 Master KPI CI & Formula `SCORE` (PR-202, PR-801 · BR-209, BR-704, Lampiran A.1/A.2, D-04, D-05)

**FR-KPI-001 — 16 KODE KPI terpasang** `[TERPASANG]`

| Urut | KODE | PERAN | BOBOT | TARGET | SATUAN | `formula_jenis` | Cap |
|---|---|---|---|---|---|---|---|
| 1 | `CIA1-1` | CIA1 | 0,40 | 0,2 | % | `MIN_RASIO_CAP` | ya |
| 2 | `CIA1-2` | CIA1 | 0,40 | 1 | % | `RASIO_TANPA_CAP` | **tidak** |
| 3 | `CIA1-3` | CIA1 | 0,20 | 4,25 | Skala 1–5 | `MIN_RASIO_CAP` | ya |
| 4 | `CIS2-1` | CIS2 | 0,40 | 0,2 | % | `MIN_RASIO_CAP` | ya |
| 5 | `CIS2-2` | CIS2 | 0,25 | 0,5 | % | `MIN_RASIO_CAP` | ya |
| 6 | `CIS2-3` | CIS2 | 0,25 | 0,5 | % | `MIN_RASIO_CAP` | ya |
| 7 | `CIS2-4` | CIS2 | 0,10 | 1 | % | `RASIO_TANPA_CAP` | **tidak** |
| 8 | `CIS1-1` | CIS1 | 0,70 | 1 | % | `MIN_RASIO_CAP` | ya (D-04) |
| 9 | `CIS1-2` | CIS1 | 0,30 | 0,2 | % | `MIN_RASIO_CAP` | ya (D-04) |
| 10 | `NON2-1` | NON2 | 0,30 | 0,5 | % | `MIN_RASIO_CAP` | ya |
| 11 | `NON2-2` | NON2 | 0,30 | 0,5 | % | `MIN_RASIO_CAP` | ya |
| 12 | `NON2-3` | NON2 | 0,20 | 1 | Ide | `MIN_RASIO_CAP` | ya |
| 13 | `NON2-4` | NON2 | 0,20 | 1 | Kali Kehadiran | `MIN_RASIO_CAP` | ya |
| 14 | `NON1-1` | NON1 | 0,20 | 1 | Kali Kehadiran | `MIN_RASIO_CAP` | ya |
| 15 | `NON1-2` | NON1 | 0,50 | 0,8 | % | `NILAI_PER100_CAP` | ya (D-05) |
| 16 | `NON1-3` | NON1 | 0,30 | 1 | Ide | `MIN_RASIO_CAP` | ya |

Σ BOBOT per PERAN = **1,00** (terverifikasi: CIA1 3 baris, CIS1 2, CIS2 4, NON1 3, NON2 4).

**FR-KPI-002 — Pengelolaan & keutuhan bobot** `[TERPASANG]`
- `ADMINISTRATOR`/`KOMITE` dapat mengubah baris `master_kpi` (bobot, target, satuan, definisi, metode, aturan, formula, `formula_jenis`, `ber_cap`, `aktif`); audit modul `MASTER_KPI` aksi `UBAH` dengan `nilai_sebelum`/`nilai_sesudah`.
- Constraint trigger `trg_master_kpi_total_bobot` (deferred) menolak COMMIT bila Σ `bobot` baris `aktif` suatu `PERAN` ≠ 1,00 → `E-KPI-001`.
- Constraint `master_kpi_cap_konsisten_cek` memaksa `formula_jenis = 'RASIO_TANPA_CAP' ⇔ ber_cap = false`.
- `kode` dan `urutan` unik → tidak boleh ada dua baris dengan urutan sama.

**FR-KPI-003 — Perhitungan `SCORE` (inti, dipakai PR-801)**
- **Masukan:** `NILAI` (angka atau `null`), `TARGET` (`master_kpi.target_default`, dapat ditimpa `TARGET PELAKSANAAN` per baris rekap), `BOBOT`, `formula_jenis`.
- **Aturan `NILAI` kosong:** `NILAI = null` (ditampilkan `"-"`) ⇒ `SCORE = 0`, baris tetap dihasilkan (BR-703, UAT-17).
- **Tiga formula** (identik dengan POJS):

| `formula_jenis` | Rumus | KODE |
|---|---|---|
| `MIN_RASIO_CAP` | `SCORE = LEAST(NILAI / TARGET, 1) * BOBOT` | 14 KODE |
| `RASIO_TANPA_CAP` | `SCORE = (NILAI / TARGET) * BOBOT` | `CIA1-2`, `CIS2-4` |
| `NILAI_PER100_CAP` | `SCORE = LEAST((NILAI / 100) / TARGET, 1) * BOBOT` | `NON1-2` (D-05) |

- **Pembagian nol:** `TARGET` wajib > 0 (constraint `master_kpi_target_cek`); `TARGET` baris rekap 0/negatif → tolak `E-KPI-003`.
- **Pembulatan:** simpan & tampilkan `SCORE` dan `NILAI` dengan **4 desimal**, pembulatan *half-up* (`0,46875 → 0,4688`).
- **Nilai di atas target diperbolehkan:** `NILAI > TARGET` tidak ditolak; pada KODE ber-cap hasil dibatasi 1, pada `RASIO_TANPA_CAP` `SCORE` dapat melebihi `BOBOT` (BR-704, D-05).

**FR-KPI-004 — Contoh uji formula (wajib lulus)**

| Kasus | Masukan | Hasil diharapkan | Rujukan |
|---|---|---|---|
| `NON2-2` di atas target | NILAI 1,25 · TARGET 0,5 · BOBOT 0,3 | `MIN(1,25/0,5,1)*0,3 = 0,3000` | UAT-18 |
| `NON1-2` post-test 85 | NILAI 85 · TARGET 0,8 · BOBOT 0,5 | `MIN((85/100)/0,8,1)*0,5 = 0,5000` | UAT-19 |
| `NON1-2` post-test 75 | NILAI 75 · TARGET 0,8 · BOBOT 0,5 | `0,4688` | D-05 |
| `NON1-2` post-test 65 | NILAI 65 · TARGET 0,8 · BOBOT 0,5 | `0,4063` | D-05 |
| `CIA1-2` tanpa cap | NILAI 120% → 1,2 · TARGET 1 · BOBOT 0,4 | `1,2*0,4 = 0,4800` (boleh > BOBOT 0,4) | D-05 |
| `NILAI` kosong | `null` | `NILAI "-"`, `SCORE 0` | UAT-17 |

**FR-KPI-005 — `TOTAL NILAI` dan `STATUS` internal (D-06)**
- `TOTAL NILAI` = Σ `SCORE` seluruh baris KODE milik seorang karyawan (dihitung SANTAN untuk tampilan internal; nilai `TOTAL NILAI` **tidak diekspor** ke POJS — BR-705).
- `STATUS` internal = `NILAI LEBIH DARI 70%` bila `TOTAL NILAI ≥ 0,7`; `NILAI KURANG DARI 70%` bila < 0,7. Tidak pernah masuk berkas ekspor (BR-705, Lampiran B.2).

### 3.7 Ideation (PR-301, PR-302, PR-303 · BR-301…BR-309)

**FR-IDE-001 — Form Ideation 4 langkah** `[TERPASANG-SKEMA]`
- Langkah: **1) Identitas** (`NIK` + tombol **Cek NIK** → server mengisi `nama`, `divisi`, `departemen` dari `master_karyawan`; nilai tidak cocok → `E-IDE-001`); **2) Masalah** (`judul`, `scope_area`, `deskripsi_kondisi`, `dampak_masalah`, dokumentasi opsional ≤ 5 MB); **3) Usulan** (`penyebab_akar_masalah`, `usulan_perbaikan`, `perkiraan_biaya` opsional); **4) Target** (minimal 1 aspek `QCDSMPEI` + target per aspek).
- Dokumentasi disimpan di bucket `santan-lampiran`; validasi tipe (`image/png|jpeg|webp`, `application/pdf`) dan ukuran ≤ 5 MB (BR-301, BR-808) → pelanggaran `E-IDE-002`.

**FR-IDE-002 — IDEA CODE** `[TERPASANG-SKEMA]`
- Format `ID-<tahun>-<dept>-<urut>` (contoh `ID-2026-DRP-07`); `urut` 2 digit urut per (`tahun`, `dept`) mulai `01`; `idea_code` **unik** di database; pembuatan dalam transaksi yang sama dengan penyimpanan ide (BR-303).

**FR-IDE-003 — Draft & hapus draft** `[TERPASANG-SKEMA]`
- Draft disimpan per langkah untuk `NIK` yang sama; `Hapus Draft` memerlukan konfirmasi; draft tidak diberi IDEA CODE sebelum dikirim.

**FR-IDE-004 — "Cek status ide saya" (publik)** `[TERPASANG-SKEMA]`
- Tanpa login: masukkan `NIK` atau `IDEA CODE` → tampilkan tahap terkini, rekomendasi, kategori proyek, status tindak lanjut, tanggal pembaruan; **tanpa** data pribadi lain (BR-302, BR-104). Rate limit: maksimum 30 permintaan/menit/IP.

**FR-IDE-005 — Penilaian ideation: gate + skoring** `[TERPASANG-SKEMA]`
- **Gate (BR-304):** 4 kriteria aktif — `K3 (Safety)`, `Komplain Fasilitas`, `Kebijakan & Regulasi Perusahaan`, `Sekadar 'Restorasi' (Fungsi Semula)`; jawaban `Ya`/`Tidak` + catatan per kriteria. Satu `Ya` ⇒ `HASIL_TAHAP_1 = 'GUGUR - TIDAK LANJUT SKORING'`, rekomendasi `TIDAK DIREKOMENDASIKAN`.
- **Skoring (BR-305):** 3 aspek skor 1–5 — Problem Definition 30%, Impact & Scope 30%, ROI sederhana 40% →
  `NILAI = round((0,30·s1 + 0,30·s2 + 0,40·s3) / 5 × 100, 1 desimal)`.
- **Rekomendasi (BR-306):** `NILAI ≥ 80` → `DIREKOMENDASIKAN`; `65 ≤ NILAI < 80` → `PERLU REVISI / PEMATANGAN IDE`; `NILAI < 65` → `TIDAK DIREKOMENDASIKAN`. Ambang dibaca dari `pengaturan_sistem` (`ideation.ambang_*`).
- **Kategori (BR-307):** `SS`/`QCC`/`QCP` **wajib** bila `NILAI ≥ 65`; boleh kosong bila gugur/tidak direkomendasikan.
- **Penilaian ulang (BR-308):** menimpa baris penilaian ide yang sama (reviewer & tanggal terakhir), riwayat lengkap di `audit_trail`.
- **Auto-antrean (BR-309):** `NILAI ≥ 65` ⇒ status tindak lanjut otomatis `ANTRIAN`.

### 3.8 Implementasi / Tindak Lanjut (PR-401…PR-405 · BR-311…BR-319)

**FR-IMP-001 — Status & papan** `[TERPASANG-SKEMA]`
- Nilai `status`: `ANTRIAN`, `PERSIAPAN & PERSETUJUAN`, `DIJALANKAN`, `SELESAI`, `DITUNDA`, `DITUTUP` (BR-311). Papan menampilkan 6 kolom sesuai urutan tersebut.

**FR-IMP-002 — State machine transisi** `[TERPASANG-SKEMA]`

| Dari | Ke | Syarat |
|---|---|---|
| `ANTRIAN` | `PERSIAPAN & PERSETUJUAN` | tim dibentuk **atau** charter diisi (QCC/QCP) |
| `PERSIAPAN & PERSETUJUAN` | `DIJALANKAN` | **gerbang tim** terpenuhi (FR-IMP-004) **dan** untuk `QCC`/`QCP` keputusan panelis `DISETUJUI` (BR-315) |
| `DIJALANKAN` | `SELESAI` | hanya dari `DIJALANKAN` (BR-312) |
| `ANTRIAN`/`PERSIAPAN & PERSETUJUAN`/`DIJALANKAN` | `DITUNDA` | wajib pilih `kendala` (BR-313) |
| `ANTRIAN`/`PERSIAPAN & PERSETUJUAN`/`DIJALANKAN`/`DITUNDA` | `DITUTUP` | wajib alasan + Lesson Learned lengkap (BR-314) |
| `DITUNDA` | `ANTRIAN`/`PERSIAPAN & PERSETUJUAN`/`DIJALANKAN` | kendala dicatat selesai (opsional) |
| transisi lain | – | ditolak `E-IMP-001` |

- Setiap transisi menulis baris riwayat (`tanggal`, `idea_code`, `dari`, `ke`, `catatan`, `oleh`, `kendala`) dan audit; catatan wajib bila status berubah (BR-318).
- Ide yang pernah `DIJALANKAN` lalu `DITUTUP` ditandai `gagal = true` untuk keperluan poin (BR-319).

**FR-IMP-003 — Penundaan, penutupan & Lesson Learned** `[TERPASANG-SKEMA]`
- `DITUNDA` → `kendala` ∈ {`Anggaran`, `Material / sparepart`, `Orang / SDM`, `Butuh dept lain`, `Lainnya`}; `Lainnya` wajib catatan (BR-313).
- `DITUTUP` → `alasan_penutupan` wajib + Lesson Learned: `penyebab` ∈ {`Teknis tidak memungkinkan`, `Biaya / anggaran`, `SDM / waktu`, `Prioritas berubah`, `Ditolak panelis / pimpinan`, lainnya}, `uraian_kejadian`, `pelajaran`, `rekomendasi`, `link_dokumen` (BR-314). Lesson Learned tidak lengkap ⇒ `E-IMP-002`.

**FR-IMP-004 — Gerbang tim & gerbang persetujuan** `[TERPASANG-SKEMA]`
- Komposisi tim (BR-316): `CI SPONSOR` wajib 1 · `CI ADVOCATE` opsional 1 · `KETUA` wajib 1 · `ANGGOTA` maks 20 · `AHLI PENDUKUNG` maks 10.
- Ukuran inti (`KETUA` + `ANGGOTA`): **SS 1–3 · QCC 3–8 · QCP 3–10**.
- Pelanggaran komposisi/ukuran ⇒ `E-IMP-003`; `DIJALANKAN` tanpa tim lengkap ⇒ `E-IMP-004`; `QCC`/`QCP` tanpa `DISETUJUI` panelis ⇒ `E-IMP-005`; `SS` tidak memerlukan persetujuan panelis.

**FR-IMP-005 — Aging antrean** `[TERPASANG-SKEMA]`
- `umur_antrean` = selisih hari sejak ide masuk `ANTRIAN` hingga kini (atau hingga keluar antrean).
- `> 3 bulan` (`aging.antrean_perlu_dibahas_bulan`) → label "perlu dibahas"; `> 6 bulan` (`aging.antrean_wajib_diputuskan_bulan`) → "wajib diputuskan" (BR-317).

### 3.9 Charter, Presentasi & Penilaian Akhir (PR-501…PR-506 · BR-401…BR-410)

**FR-CHT-001 — Project Charter** `[TERPASANG-SKEMA]`
- Wajib untuk `QCC`/`QCP` (`KATEGORI_CHARTER = QCC, QCP`); `SS` tidak wajib (BR-401).
- Isi wajib: `Business Case`, `Peluang / Masalah`, `Goal Statement (Sasaran)`, `Project Scope`, `Target Selesai`; opsional: `Target Mulai`, `Milestone/Tahapan`, `Link Presentasi` (BR-402). Kolom wajib kosong ⇒ `E-CHT-001`.

**FR-CHT-002 — Skor charter 5 pilar** `[TERPASANG-SKEMA]`
- Pilar & bobot: Ketajaman Judul & Analisis Tema **20%** · Formulasi Target (SMART) **20%** · Kelayakan & Komposisi Tim **15%** · Rencana Kerja & Time Schedule (5W2H, DMAIC) **20%** · Potensi Benefit & Prediksi Risiko **25%** (BR-403).
- `nilai_pilar = bobot × skor(1–5) × 20`; `TOTAL SKOR = Σ nilai_pilar` (rentang 0–100).
- Status: `> 85` → `APPROVED (High Potential)`; `70–85` → `APPROVED (Standard)`; `50–69` → `REVISED`; `< 50` → `REJECTED / DROP` (BR-404).
- Keputusan presentasi: `DIJADWALKAN`, `DISETUJUI`, `REVISI`, `DITOLAK`.

**FR-CHT-003 — Presentasi berulang** `[TERPASANG-SKEMA]`
- Presentasi dicatat per ke-`n` (`presentasi_ke = 1, 2, …`); **keputusan terakhir yang berlaku** (BR-405). `DISETUJUI` membuka gerbang `DIJALANKAN` untuk `QCC`/`QCP` (FR-IMP-002).

**FR-AKH-001 — Kriteria penilaian akhir** `[TERPASANG-SKEMA]`
- Setelah proyek `SELESAI`: `SS` → **9 item** dalam 4 grup (Kualitas Ide & Orisinalitas, Pengembangan & Kreativitas Solusi, Dampak Hasil & Standarisasi); `QCC`/`QCP` → **11 item** dalam 5 tahap **DMAIC** (DEFINE, MEASURE, ANALYZE, IMPROVE, CONTROL) (BR-406).
- `nilai_item = bobot × skor(1–5) × 20`; total 0–100. Bobot & panduan skor diambil dari konfigurasi (FR-SET-004).

**FR-AKH-002 — Sesi penilaian & verifikasi panelis** `[TERPASANG-SKEMA]`
- Komite menjadwalkan sesi (tanggal, jam, lokasi, daftar panelis) → token/QR sesi → panelis memverifikasi **nama panelis + 4 digit NIK** → mengirim skor. Pengiriman ulang oleh panelis yang sama **mengganti** skor sebelumnya (BR-407).
- Nilai akhir hanya dapat dicatat bila sesi penilaian akhir sudah dijadwalkan, kecuali nilai akhir sudah ada sebelumnya (BR-409).

**FR-AKH-003 — Nilai akhir konsensus & pemetaan poin** `[TERPASANG-SKEMA]`
- Komite menetapkan `nilai_akhir` (konsensus) → pemetaan band: `> 84,9` = poin tertinggi; `70–84,9` = poin tengah; `< 70` = poin dasar (BR-408). Nilai disimpan beserta panelis & rincian item.

**FR-AKH-004 — Berita acara** `[TERPASANG-SKEMA]`
- Satu berita acara per sesi: tim, kriteria, skor tiap panelis, tanda tangan panelis, hasil resmi (BR-410); disimpan sebagai berkas di `santan-lampiran` + metadata.

### 3.10 Laporan Hasil & Saving (PR-601, PR-602 · BR-501…BR-507)

**FR-HSL-001 — Status & syarat laporan** `[TERPASANG-SKEMA]`
- Status: `DRAF` → `DIKIRIM` → (`TERVERIFIKASI` | `KOREKSI`) (BR-502). Laporan `DIKIRIM` tidak dapat diubah tim; `TERVERIFIKASI` terkunci permanen.
- Dibuka setelah nilai akhir tersimpan **dan** proyek `SELESAI` (BR-501).
- Syarat kirim (BR-503): `No. SOP / WI` terisi; minimal 1 `realisasi_target` dengan `sebelum` & `sesudah` (aspek `QCDSMPEI`, capaian `TERCAPAI`/`SEBAGIAN`/`BELUM`); bila **bukan** "tanpa saving finansial" → minimal 1 `saving_komponen` dengan `dasar_perhitungan` + `link_data`. Kekurangan ⇒ `E-HSL-001`.

**FR-HSL-002 — Perhitungan klaim** `[TERPASANG-SKEMA]`
- `Gross Klaim = Σ klaim komponen`; `Net Klaim = Gross Klaim − Biaya Implementasi − Biaya Rutin (tahun 1)` (BR-504).

**FR-HSL-003 — Verifikasi saving** `[TERPASANG-SKEMA]`
- `KOMITE`/`FINANCE`: untuk tiap komponen isi `nilai_terverifikasi` + `jenis` (`HARD`/`SOFT`); keputusan `TERVERIFIKASI` atau `KOREKSI` (**catatan wajib** untuk `KOREKSI`); verifikator & tanggal wajib (BR-505). Catatan kosong pada `KOREKSI` ⇒ `E-HSL-002`.

**FR-HSL-004 — Net terverifikasi & jenis saving** `[TERPASANG-SKEMA]`
- `Net Terverifikasi = Σ nilai_terverifikasi − Biaya Implementasi − Biaya Rutin`; `jenis_saving` = `NON-FINANSIAL` (tanpa saving/semua 0), `HARD` (semua komponen terverifikasi > 0 berjenis HARD), `SOFT` (semua SOFT), `CAMPURAN` (BR-506).

**FR-HSL-005 — Hanya saving terverifikasi** `[TERPASANG-SKEMA]`
- Laporan, dashboard, dan angka capaian CI hanya memakai nilai berstatus `TERVERIFIKASI` (BR-507).

### 3.11 Poin & Hadiah (PR-701…PR-706 · BR-601…BR-611)

**FR-POIN-001 — Standar poin (parameter)** `[TERPASANG-SKEMA]`

| Parameter | Default | Rujukan |
|---|---|---|
| Poin tim per band skor — `SS` | 10 / 20 / 30 | BR-603 |
| Poin tim per band skor — `QCC` | 100 / 150 / 200 | BR-603 |
| Poin tim per band skor — `QCP` | 150 / 200 / 250 | BR-603 |
| Band skor | `< 70` / `70–84,9` / `> 84,9` | BR-408, BR-603 |
| Bobot peran | `KETUA` 3 · `ANGGOTA` 2 · `AHLI PENDUKUNG` 1 · `CI SPONSOR` 1 · `CI ADVOCATE` 0 | BR-604 |
| Poin orang per tahap — `SS` | ide 1 · tolak 0 · setuju 0 · gagal 1 | BR-605 |
| Poin orang per tahap — `QCC`/`QCP` | ide 1 · tolak 1 · setuju 2 · gagal 2 | BR-605 |
| Kuota ide berpoin | 5 per orang per tahun (0 = tanpa batas) | BR-606 |

**FR-POIN-002 — Buku Poin append-only** `[TERPASANG-SKEMA]`
- Kolom: `id_mutasi`, `tanggal`, `nik`, `nama`, `dept`, `jenis` (`MASUK`/`KOREKSI`), `sumber`, `kategori`, `peran`, `poin`, `keterangan`, `dicatat_oleh`, `tahap` (`IDE`/`CHARTER`/`GAGAL`/`HASIL`).
- Append-only: kesalahan tidak diedit, dikoreksi lewat baris `KOREKSI` (pelaku, alasan, tanggal) — BR-601. Trigger penjaga setara `tolak_perubahan_audit()`.

**FR-POIN-003 — Pembagian poin tim** `[TERPASANG-SKEMA]`
- `total_bobot` = Σ bobot peran seluruh anggota bertim; `poin_orang = floor(poin_tim × bobot_peran ÷ total_bobot)`; sisa pembulatan diberikan ke `KETUA` (atau bobot terbesar) (BR-604). `CI ADVOCATE` (bobot 0) tidak menerima poin.
- Contoh: poin tim 150; tim = Ketua (3) + 2 Anggota (2, 2) + 1 Ahli (1) → total bobot 8 → Ketua 56, Anggota 37 & 37, Ahli 18; sisa 2 → Ketua **58**.

**FR-POIN-004 — Kuota ide berpoin** `[TERPASANG-SKEMA]`
- Maksimum `poin.kuota_ide_per_orang_per_tahun` (default 5) ide berpoin per orang per tahun; ide ke-6 dst. tetap dinilai & dapat dijalankan tetapi **tanpa poin ide** (BR-606).

**FR-POIN-005 — Pembekuan poin IDE & CHARTER** `[TERPASANG-SKEMA]`
- Poin tahap `IDE` dan `CHARTER` bersifat beku: anggota yang masuk tim setelahnya tidak ikut menerima poin charter (BR-607).

**FR-POIN-006 — Perubahan standar poin** `[TERPASANG-SKEMA]`
- Poin yang sudah tercatat di Buku Poin **tidak berubah**; perubahan parameter hanya berlaku untuk perhitungan berikutnya (BR-608).

**FR-POIN-007 — Katalog & penukaran hadiah** `[TERPASANG-SKEMA]`
- Katalog: `id_hadiah`, nama, poin, stok, batas per orang per tahun, link foto, keterangan, aktif (BR-610); hadiah nonaktif tidak tampil di portal.
- Penukaran (BR-609): `DIAJUKAN` (**poin ditahan**) → `SIAP DIAMBIL` → diserahkan (cek ID card) ⇒ **poin dipotong**, stok berkurang; pembatalan ⇒ poin kembali penuh. Portal memakai nama + 4 digit NIK.
- Saldo = Σ `MASUK` − Σ terpakai − Σ ditahan.

**FR-POIN-008 — Koreksi & hitung poin tertinggal** `[TERPASANG-SKEMA]`
- **Hitung poin tertinggal**: membandingkan hak poin (ide/proyek yang memenuhi syarat) dengan isi Buku Poin → menghasilkan usulan baris `MASUK`/`KOREKSI` untuk disetujui Komite (BR-611).
- **Koreksi manual**: Komite memilih karyawan, jumlah poin, alasan wajib → baris `KOREKSI` + audit.

### 3.12 Rekap Capaian CI & Ekspor POJS (PR-801, PR-802 · BR-701…BR-711)

**FR-REK-001 — Mesin penetapan `PERAN` CI (D-02)** `[TERPASANG-SKEMA]`
- Hanya untuk `master_karyawan.peran_ci_override = false`.
- Aturan berurutan: (a) ditugaskan sebagai CI Advocate → `CIA1`; (b) pimpinan yang memiliki CI Advocate → `CIS2`; (c) pimpinan yang memiliki tim ber-KPI → `NON2`; (d) CI Sponsor tanpa tim → `CIS1`; (e) pimpinan tanpa tim → `NON1` (BR-702).
- Masukan: penugasan tim (`ide_tim`), kepemilikan KPI/pelatihan, `Role` + `Groupings` master.

**FR-REK-002 — Perhitungan `NILAI` per `METODE PENGUKURAN`** `[TERPASANG-SKEMA]`

| KODE | Metode (Lampiran A.2) |
|---|---|
| `CIA1-1`, `CIS1-2` | progress aktual proyek (%) |
| `CIS2-1` | rata-rata progres aktual seluruh proyek (%) |
| `CIA1-2` | pelatihan terlaksana ÷ direncanakan × 100% |
| `CIA1-3` | rata-rata umpan balik peserta (skala 1–5) |
| `CIS2-2`, `NON2-1` | anggota tim mengikuti pelatihan ÷ anggota tim wajib pelatihan × 100% |
| `CIS2-3`, `NON2-2` | anggota tim mengajukan ide ÷ anggota tim yang telah dilatih × 100% |
| `CIS2-4`, `CIS1-1` | jumlah kehadiran workshop |
| `NON2-3`, `NON1-3` | jumlah ide yang diajukan |
| `NON2-4`, `NON1-1` | jumlah kehadiran pelatihan |
| `NON1-2` | nilai post-test (%) |

- Data tidak tersedia ⇒ `NILAI = "-"` (null) dan `SCORE = 0` (BR-703). Batas waktu capaian: s.d. **30 November** tahun siklus (`siklus.cutoff_bulan`, BR-706, D-09).

**FR-REK-003 — Rekap internal (19 kolom, Lampiran B.1)** `[TERPASANG-SKEMA]`
- Satu baris per (`ID KARYAWAN`, `KODE KPI`) untuk karyawan **aktif** (BR-207, BR-701).
- Kolom: `No`, `NIK`, `NAMA LENGKAP`, `DIVISI`, `DEPARTEMEN`, `PERAN`, `DEFINISI PERAN`, `STATUS`, `TOTAL NILAI`, `KODE KPI`, `INDIKATOR PENILAIAN`, `DEFINISI`, `METODE PENGUKURAN`, `NILAI`, `BOBOT`, `TARGET PELAKSANAAN`, `UOM`, `SCORE`, `FORMULA SCORE`.

**FR-REK-004 — Ekspor 16 kolom siap unggah POJS** `[TERPASANG-SKEMA]`
- Urutan & judul **persis**: `No; ID KARYAWAN; NAMA; UNIT USAHA; DIVISI; DEPARTEMEN; PERAN; DEFINISI PERAN; KODE; INDIKATOR PENILAIAN; DEFINISI; NILAI; BOBOT; TARGET; SCORE; DATA PENDUKUNG` (BR-707).
- Kolom internal **tidak** diekspor: `STATUS`, `TOTAL NILAI`, `METODE PENGUKURAN`, `UOM`, `FORMULA SCORE`; `FINAL SCORE` tidak dikirim (BR-705).
- Validasi pra-unduh setara parser POJS (BR-708): kolom wajib `ID KARYAWAN`, `NAMA`, `UNIT USAHA`; duplikat `ID KARYAWAN` + nama sama = multi-baris indikator (sah); duplikat + nama beda = error `E-REK-001`; angka `0.2`/`0,2`/`20%` diterima.
- `NAMA`, `DIVISI`, `DEPARTEMEN`, `UNIT USAHA` selalu dari master (BR-709).

**FR-REK-005 — Isi `DATA PENDUKUNG` (D-03)** `[TERPASANG-SKEMA]`
- Format: `• <Judul> [<KATEGORI> - <FASE> (<progres>%)]`, antar-butir dipisah `; `; bila ada saving terverifikasi ditambahkan `(saving terverifikasi Rp<nilai>)` pada butir yang sama. Tanpa proyek → sel kosong.

**FR-REK-006 — Log ekspor** `[TERPASANG-SKEMA]`
- Setiap ekspor dicatat: pelaku, waktu, tahun siklus, jumlah baris, filter unit/divisi/departemen; audit modul `EKSPOR` aksi `EKSPOR_POJS`.

**FR-REK-007 — Kirim otomatis ke POJS** `[RENCANA-GO-LIVE]` (PR-803)
- Batch per `UNIT USAHA`; kunci idempotensi (`ID KARYAWAN`, `UNIT USAHA`, tahun siklus, versi/checksum); status kirim `Belum dikirim` / `Terkirim` / `Diverifikasi` / `Revisi` / `Ditolak` beserta waktu, aktor, catatan; gagal → retry dengan backoff + log; kirim ulang versi sama tidak menambah baris; mode unggah manual tetap tersedia (BR-712, BR-713).

### 3.13 Dokumen, Template & Notifikasi (PR-106, PR-107 · BR-802, BR-808, BR-104, BR-105)

**FR-DOK-001 — Dokumen & template** `[TERPASANG-SKEMA]`
- Data: tabel `dokumen` — `judul`, `kategori` (`MATERI`/`TEMPLATE`/`PANDUAN`/`REFERENSI_PROJECT`), `untuk` (`SEMUA`/`KARYAWAN`/`PIC`/`KOMITE`), `link`, `jenis`, `keterangan`, `tampil_di_form`, `aktif`.
- Kelola: hanya `ADMINISTRATOR`; setiap perubahan → audit modul `DOKUMEN`, aksi `BUAT`/`UBAH`/`NONAKTIFKAN`.
- Tampil: pengguna hanya melihat dokumen `aktif` yang `untuk`-nya cocok dengan perannya (BR-104, BR-105); dokumen dengan `tampil_di_form = true` muncul di Form Ideation (FR-IDE-001).

**FR-DOK-002 — Berkas lampiran dokumen**
- Berkas fisik (bila ada) disimpan di bucket `santan-lampiran` (BR-808); tipe & ukuran mengikuti batas bucket (≤ 5 MB).

**FR-NOTIF-001 — Notifikasi "perlu tindakan"** `[TERPASANG-SKEMA]`
- Data: tabel `notifikasi` — `jenis`, `ide_id`, `untuk_peran`, `untuk_id_karyawan`, `pesan`, `dibaca_pada`.
- Jenis (BR-802): `JADWALKAN_PRESENTASI_CHARTER`, `JADWALKAN_PENILAIAN_AKHIR`, `PROYEK_ANTREAN`, `LAPORAN_BELUM_DIKIRIM`, `VERIFIKASI_MENUNGGU`.
- Penerima: salah satu dari `untuk_peran` (mis. `KOMITE`) atau `untuk_id_karyawan` (ditegakkan constraint).
- Ambang waktu mengikuti `pengaturan_sistem` (`sla.*`, `aging.*`); menandai sudah dibaca mengisi `dibaca_pada`.

---

## 4. DDL & Migrasi Terpasang

### 4.1 Berkas migrasi (urutan penerapan) `[TERPASANG 31 Des 2026]`

| # | Berkas (`docs/sql/migrations/`) | Nama migrasi | Isi utama |
|---|---|---|---|
| 00 | `00_fondasi_enum_fungsi.sql` | `fondasi_enum_fungsi` | 3 enum (`peran_ci`, `peran_aplikasi`, `kategori_project`), fungsi `set_diperbarui_pada()`, `tolak_perubahan_audit()` |
| 01 | `01_master_karyawan.sql` | `01_master_karyawan` | `master_unit_usaha`, `master_departemen`, `master_karyawan_unggah`, `master_karyawan_unggah_gagal`, `master_karyawan` + index + trigger |
| 02 | `02_master_kpi.sql` | `02_master_kpi` | `master_kpi` + constraint + constraint trigger Σbobot |
| 03 | `03_pengguna_sesi_rbac.sql` | `03_pengguna_sesi_rbac` | `pengguna_aplikasi`, `pengguna_peran`, `sesi_pengguna` + index |
| 04 | `04_audit_trail.sql` | `04_audit_trail` | `audit_trail` + 4 index + trigger append-only |
| 05 | `05_pengaturan_sistem.sql` | `05_pengaturan_sistem` | `pengaturan_sistem` + 13 nilai default BRD |
| 06 | `06_seed_master_kpi.sql` | `06_seed_master_kpi` | 16 baris `master_kpi` (Lampiran A.1/A.2) |
| 07 | `07_storage_bucket.sql` | `07_storage_bucket` | bucket privat `santan-lampiran` (5 MB, image + pdf) |
| 08 | `08_rls_hardening.sql` | `08_rls_hardening` | RLS 11 tabel, cabut hak `anon`/`authenticated`, *default privileges* |
| 09 | `09_g2_enum_dan_helper.sql` | `09_g2_enum_dan_helper` | 7 enum G2, fungsi `tolak_ubah_log()`, kolom `master_departemen.kode_dept` |
| 10 | `10_g2_kriteria_dan_nomor_urut.sql` | `10_g2_kriteria_dan_nomor_urut` | `master_kriteria_gugur` + seed 5 kriteria (4 aktif), `master_kriteria_skor` + seed 3 aspek (30/30/40), `ide_nomor_urut`, fungsi `buat_idea_code()` |
| 11 | `11_g2_ide_inti.sql` | `11_g2_ide_inti` | `ide`, `ide_target`, `ide_draft`, `ide_dokumentasi` + index + trigger |
| 12 | `12_g2_penilaian.sql` | `12_g2_penilaian` | `ide_penilaian` (1 baris per ide), `ide_penilaian_gate` |
| 13 | `13_g2_implementasi.sql` | `13_g2_implementasi` | `ide_riwayat_status` (append-only), `ide_tim` + 3 unique index parsial + `periksa_batas_tim()`, `ide_lessons_learned` |
| 14 | `14_g2_rls.sql` | `14_g2_rls` | RLS 12 tabel G2, cabut hak `anon`/`authenticated`, grant `service_role` |
| 15 | `15_g3_enum.sql` | `15_g3_enum` | 11 enum G3 (kelompok/kriteria, sesi, laporan, saving, pelatihan) |
| 16 | `16_g3_kriteria.sql` | `16_g3_kriteria` | `master_kriteria_charter` + seed 5 pilar (Σ=1,00), `master_kriteria_akhir` (tanpa seed), trigger Σbobot, 3 ambang charter di `pengaturan_sistem` |
| 17 | `17_g3_pelatihan.sql` | `17_g3_pelatihan` | `pelatihan`, `pelatihan_peserta` + index + trigger |
| 18 | `18_g3_charter_sesi.sql` | `18_g3_charter_sesi` | `charter`, `sesi_penilaian`, `sesi_panelis`, `nilai_panelis` |
| 19 | `19_g3_presentasi_berita_acara.sql` | `19_g3_presentasi_berita_acara` | `charter_presentasi` (+ constraint status↔ambang), `berita_acara` |
| 20 | `20_g3_penilaian_akhir.sql` | `20_g3_penilaian_akhir` | `penilaian_akhir` (+ constraint band, trigger kelompok), `penilaian_akhir_item` |
| 21 | `21_g3_laporan_saving.sql` | `21_g3_laporan_saving` | `laporan_hasil`, `saving_komponen`, `realisasi_target` |
| 22 | `22_g3_rls.sql` | `22_g3_rls` | RLS 15 tabel G3, cabut hak `anon`/`authenticated`, grant `service_role` |
| 23 | `23_g4_enum.sql` | `23_g4_enum` | 6 enum G4 (mutasi poin, tahap poin, status penukaran, kategori/untuk dokumen, jenis perlu tindakan) |
| 24 | `24_g4_standar_poin_katalog.sql` | `24_g4_standar_poin_katalog` | `standar_poin` + 9 seed BR-603/604/605/408, `katalog_hadiah` |
| 25 | `25_g4_dokumen_notifikasi.sql` | `25_g4_dokumen_notifikasi` | `dokumen`, `notifikasi` + 3 index |
| 26 | `26_g4_buku_poin.sql` | `26_g4_buku_poin` | `buku_poin` + 4 index + trigger append-only |
| 27 | `27_g4_penukaran_saldo.sql` | `27_g4_penukaran_saldo` | `penukaran_hadiah` + view `v_saldo_poin` (grant `service_role`) |
| 28 | `28_g4_rls.sql` | `28_g4_rls` | RLS 6 tabel G4, cabut hak `anon`/`authenticated`, grant `service_role` |
| 29 | `29_g5_enum.sql` | `29_g5_enum` | 3 enum G5: `status_rekap`, `status_kirim_pojs`, `mode_ekspor` |
| 30 | `30_g5_rekap.sql` | `30_g5_rekap` | `rekap_proses` (+ partial unique 1 FINAL/tahun), `rekap_baris` (+ `status_internal` generated, 4 index) |
| 31 | `31_g5_ekspor_kirim.sql` | `31_g5_ekspor_kirim` | `ekspor_log`, `kirim_pojs_batch` (unik idempotensi), `kirim_pojs_baris` |
| 32 | `32_g5_rls.sql` | `32_g5_rls` | RLS 5 tabel G5, cabut hak `anon`/`authenticated`, grant `service_role` |

Total **33 migrasi** (9 G1 + 6 G2 + 8 G3 + 6 G4 + 4 G5), tercatat di Supabase (`list_migrations`).

### 4.2 Hasil verifikasi pasca-migrasi
`docs/sql/verify_g1.sql` (read-only) dijalankan lewat MCP `execute_sql`:

| Pemeriksaan | Hasil |
|---|---|
| Tabel `public` | **11** |
| Tabel dengan RLS aktif | **11 / 11** |
| Policy permissive | **0** (default deny) |
| Foreign key | 5 |
| Baris `master_kpi` | **16** · Σ bobot per PERAN = 1,00 (CIA1 3 · CIS1 2 · CIS2 4 · NON1 3 · NON2 4) |
| KODE tanpa cap | `CIA1-2`, `CIS2-4` (sesuai D-05) |
| Baris `pengaturan_sistem` | 13 |
| Enum `public` | 3 |
| Trigger non-internal | 6 |
| Fungsi `public` | 3 |
| Bucket Storage | `santan-lampiran` · privat · limit 5.242.880 byte |
| Hak tabel untuk `anon` | **0** |
| Hak tabel untuk `service_role` | 77 |

**Setelah migrasi G2 (`09`…`14`) — `docs/sql/verify_g2.sql`:**

| Pemeriksaan | Hasil |
|---|---|
| Tabel `public` | **23** (11 G1 + 12 G2) |
| RLS aktif / policy | **23 / 23** · **0 policy** |
| Foreign key | 16 (naik dari 5) |
| Kriteria gugur | 5 baris — 4 aktif + `PLAGIAT_DUPLIKASI_ILEGAL` nonaktif |
| Kriteria skor | 3 baris — 0,30 / 0,30 / 0,40 |
| Enum / fungsi `public` | 10 / 6 |
| Hak `anon` / `service_role` | **0** / 161 |

**Setelah migrasi G3 (`15`…`22`) — `docs/sql/verify_g3.sql`:**

| Pemeriksaan | Hasil |
|---|---|
| Tabel `public` | **38** (11 G1 + 12 G2 + 15 G3) |
| RLS aktif / policy | **38 / 38** · **0 policy** |
| Foreign key | 34 |
| Kriteria charter | 5 baris — Σ bobot **1,00** (0,20/0,20/0,15/0,20/0,25) |
| Kriteria akhir | **0 baris** (dimuat dari sheet E-SANTAN / Komite) |
| `pengaturan_sistem` | 16 (13 + 3 ambang charter) |
| Enum / fungsi / trigger | 21 / 8 / 18 |
| Hak `anon` / `service_role` | **0** / 266 |

**Setelah migrasi G4 (`23`…`28`) — `docs/sql/verify_g4.sql`:**

| Pemeriksaan | Hasil |
|---|---|
| Tabel `public` | **44** (11 G1 + 12 G2 + 15 G3 + 6 G4) |
| View `public` | `v_saldo_poin` |
| RLS aktif / policy | **44 / 44** · **0 policy** |
| Foreign key | 40 |
| `standar_poin` | **9 parameter** (poin tim SS/QCC/QCP, poin orang, bobot peran, ambang band) |
| Enum / trigger | 27 / 22 |
| Hak `anon` / `service_role` | **0** / 315 |

**Setelah migrasi G5 (`29`…`32`) — `docs/sql/verify_g5.sql`:**

| Pemeriksaan | Hasil |
|---|---|
| Tabel `public` | **49** (11 G1 + 12 G2 + 15 G3 + 6 G4 + 5 G5) |
| RLS aktif / policy | **49 / 49** · **0 policy** |
| Foreign key | 46 |
| Unique index kunci | `rekap_proses_final_uidx`, `rekap_baris_unik`, `kirim_pojs_batch_unik`, `kirim_pojs_baris_unik` |
| Kolom generated | `master_karyawan.aktif`, `rekap_baris.status_internal` |
| Enum / trigger | 30 / 22 |
| Hak `anon` / `service_role` | **0** / 350 |

### 4.3 Cara menerapkan migrasi berikutnya
1. Tambahkan berkas `docs/sql/migrations/NN_<nama>.sql` (nomor lanjut, snake_case).
2. Terapkan dengan MCP `apply_migration({ name: "<nama>", query: <isi berkas> })`.
3. Verifikasi dengan `list_tables` + kueri `docs/sql/verify_g*.sql`.
4. **Dilarang**: `drop table`, `truncate`, atau mengubah data transaksi di dalam migrasi (BR-804 Zero-Data-Loss). Perubahan kolom dilakukan aditif (`add column`, nullable atau berdefault); perubahan tipe data wajib disertai rencana kompatibilitas mundur.

---

## 5. Kontrak Server (`/api`) — Fase Demo

Semua endpoint memakai sesi cookie (FR-AUTH-002) dan memeriksa peran + cakupan (FR-RBAC-003). Endpoint bertanda `[TERPASANG]` siap diimplementasikan langsung di atas tabel G1.

| Method | Path | PR | Ringkasan | Status data |
|---|---|---|---|---|
| `POST` | `/api/auth/login` | PR-101 | `{ id_karyawan, pin }` → set cookie sesi | `[TERPASANG]` |
| `POST` | `/api/auth/logout` | PR-101 | cabut sesi | `[TERPASANG]` |
| `GET` | `/api/auth/sesi` | PR-102 | profil + peran + cakupan pengguna | `[TERPASANG]` |
| `GET` | `/api/master/karyawan` | PR-201 | daftar + filter + paginasi | `[TERPASANG]` |
| `POST` | `/api/master/karyawan/unggah` | PR-201 | unggah `.xlsx`/`.csv` → laporan validasi | `[TERPASANG]` |
| `GET` | `/api/master/karyawan/unggah/{id}/gagal.csv` | PR-201 | unduh baris gagal | `[TERPASANG]` |
| `POST` | `/api/master/karyawan/{id_karyawan}/peran` | PR-201 | override `PERAN` CI (+alasan) | `[TERPASANG]` |
| `GET` | `/api/master/kpi` | PR-202 | daftar 16 KODE KPI | `[TERPASANG]` |
| `PATCH` | `/api/master/kpi/{kode}` | PR-202 | ubah bobot/target/definisi (validasi Σbobot) | `[TERPASANG]` |
| `GET` | `/api/pengaturan` | PR-105 | daftar parameter | `[TERPASANG]` |
| `PATCH` | `/api/pengaturan/{kunci}` | PR-105 | ubah nilai (+audit) | `[TERPASANG]` |
| `GET` | `/api/audit` | PR-104 | daftar audit + filter | `[TERPASANG]` |
| `GET` · `POST` · `PATCH` | `/api/akses/peran` | PR-102 | kelola `pengguna_peran` | `[TERPASANG]` |
| `POST` | `/api/ide` | PR-301 | buat ide + IDEA CODE | `[TERPASANG-SKEMA]` |
| `POST` | `/api/ide/{idea_code}/nilai` | PR-303 | gate + skoring | `[TERPASANG-SKEMA]` |
| `GET` | `/api/ide/status` | PR-302 | cek status publik | `[TERPASANG-SKEMA]` |
| `GET` | `/api/rekap` · `POST /api/rekap/ekspor` | PR-801, PR-802 | rekap & ekspor 16 kolom | `[TERPASANG-SKEMA]` |

---

## 6. Kode Galat & Pesan

| Kode | HTTP | Pesan (ID) | Kondisi |
|---|---|---|---|
| `E-AUTH-001` | 401 | ID Karyawan tidak ditemukan | `id_karyawan` tidak ada di master |
| `E-AUTH-002` | 403 | Karyawan/akun tidak aktif | `aktif = false` atau `pengguna_aplikasi.aktif = false` |
| `E-AUTH-003` | 401 | 4 digit NIK tidak sesuai | PIN salah |
| `E-AUTH-004` | 401 | Sesi tidak valid atau kedaluwarsa | cookie hilang/kedaluwarsa/dicabut |
| `E-RBAC-001` | 403 | Tidak berwenang atas aksi ini | peran atau cakupan tidak memenuhi |
| `E-AUDIT-001` | 500 | Gagal mencatat audit | transaksi dibatalkan seluruhnya |
| `E-SET-001` | 400 | Nilai parameter tidak sesuai tipe | JSON tidak sesuai tipe kunci |
| `E-MK-001` | 400 | Kolom wajib tidak ditemukan: … | header berkas tidak lengkap |
| `E-MK-002`…`E-MK-008`, `E-MK-012`…`E-MK-015` | – | (dikembalikan pada laporan baris gagal, bukan HTTP error) | lihat FR-MK-002 |
| `E-MK-010` | 500 | Unggahan dibatalkan seluruhnya | kegagalan database saat unggah |
| `E-MK-011` | 409 | Karyawan masih direferensikan transaksi | hapus permanen ditolak |
| `E-KPI-001` | 409 | Total BOBOT untuk PERAN … harus 1,00 | pelanggaran Σbobot |
| `E-KPI-003` | 422 | TARGET harus lebih besar dari 0 | target tidak valid pada rekap |
| `E-IDE-001` | 422 | NIK tidak cocok dengan master karyawan | Cek NIK gagal |
| `E-IDE-002` | 413 | Dokumentasi melebihi 5 MB / tipe tidak diizinkan | validasi lampiran |
| `E-IMP-001` | 409 | Perubahan status tidak diizinkan | transisi tidak ada di state machine |
| `E-IMP-002` | 422 | Lesson Learned belum lengkap | penutupan tanpa data lengkap |
| `E-IMP-003` | 422 | Komposisi/ukuran tim tidak sesuai kategori | pelanggaran BR-316 |
| `E-IMP-004` | 409 | Tim belum lengkap | `DIJALANKAN` tanpa tim lengkap |
| `E-IMP-005` | 409 | Persetujuan panelis belum ada | `QCC`/`QCP` belum `DISETUJUI` |
| `E-CHT-001` | 422 | Kolom wajib charter kosong | BR-402 |
| `E-HSL-001` | 422 | Syarat kirim laporan belum lengkap | BR-503 |
| `E-HSL-002` | 422 | Catatan wajib untuk keputusan KOREKSI | BR-505 |
| `E-REK-001` | 422 | ID KARYAWAN duplikat dengan nama berbeda | validasi ekspor (BR-708) |

Format galat API: `{ "error": { "kode": "E-…", "pesan": "…", "detail": { … } } }` dengan `pesan` mengikuti bahasa aktif (ID/EN).

---

## 7. Kriteria Uji Fungsional

| Kode | Skenario | Ekspektasi | Rujukan |
|---|---|---|---|
| `FR-UJI-01` | Login `ID Karyawan` + 4 digit terakhir NIK | Sesi terbentuk (cookie HttpOnly, 8 jam); `sesi_pengguna.token_hash` tersimpan sebagai hash | FR-AUTH-001 |
| `FR-UJI-02` | PIN salah / karyawan nonaktif | `E-AUTH-003` / `E-AUTH-002`; tidak ada sesi dibuat | FR-AUTH-001 |
| `FR-UJI-03` | Akses endpoint tanpa sesi | HTTP 401 `E-AUTH-004` | FR-AUTH-002 |
| `FR-UJI-04` | `PIC_DEPARTEMEN` menilai ide departemen di luar cakupan | HTTP 403 `E-RBAC-001` | FR-RBAC-003 |
| `FR-UJI-05` | Unggah master: 1 baris duplikat `ID Karyawan` di berkas + 1 baris tanpa `Unit Usaha` | `E-MK-003` & `E-MK-006` dengan nomor baris; baris valid lain tersimpan | UAT-01, FR-MK-002 |
| `FR-UJI-06` | Unggah ulang berkas sama tanpa perubahan | Tidak ada perubahan data, tidak ada audit baru | FR-MK-004 |
| `FR-UJI-07` | Ubah `bobot` satu KODE sehingga Σ per PERAN ≠ 1,00 | COMMIT ditolak `E-KPI-001` | FR-KPI-002 |
| `FR-UJI-08` | `NON2-2` NILAI 1,25 · TARGET 0,5 · BOBOT 0,3 | `SCORE = 0,3000` | UAT-18, FR-KPI-003 |
| `FR-UJI-09` | `NON1-2` NILAI 85 · TARGET 0,8 · BOBOT 0,5 | `SCORE = 0,5000` | UAT-19, FR-KPI-003 |
| `FR-UJI-10` | `NON1-2` NILAI 75 dan 65 | `0,4688` dan `0,4063` | D-05, FR-KPI-003 |
| `FR-UJI-11` | `CIA1-2` NILAI 120% · TARGET 1 · BOBOT 0,4 | `SCORE = 0,4800` (boleh > BOBOT) | D-05, FR-KPI-003 |
| `FR-UJI-12` | `NILAI` kosong | `NILAI "-"`, `SCORE 0` | UAT-17, FR-KPI-003 |
| `FR-UJI-13` | `UPDATE`/`DELETE` pada `audit_trail` | Ditolak trigger (SQLSTATE `42501`) | FR-AUDIT-002 |
| `FR-UJI-14` | Akses REST langsung sebagai `anon` ke tabel `public` | Ditolak (RLS default deny, 0 hak) | §1.5, FR-RBAC-003 |
| `FR-UJI-15` | Ubah penilaian ide | Baris audit: pelaku, waktu, nilai sebelum → sesudah | UAT-21, FR-AUDIT-001 |
| `FR-UJI-16` | Gate ide: satu kriteria `Ya` | `GUGUR - TIDAK LANJUT SKORING`, `TIDAK DIREKOMENDASIKAN`, tidak masuk antrean | UAT-03, FR-IDE-005 |
| `FR-UJI-17` | Skor ide 5/5/5 | `NILAI = 100`, `DIREKOMENDASIKAN`, kategori wajib | UAT-04, FR-IDE-005 |
| `FR-UJI-18` | Skor batas 79,9 / 65 / 64,9 | Rekomendasi sesuai ambang 80/65; kategori wajib ≥ 65 | UAT-05, FR-IDE-005 |
| `FR-UJI-19` | `QCC` `DIJALANKAN` tanpa persetujuan panelis / tim lengkap | Ditolak `E-IMP-005` / `E-IMP-004` | UAT-06, FR-IMP-004 |
| `FR-UJI-20` | Tutup proyek tanpa Lesson Learned | Ditolak `E-IMP-002` | UAT-07, FR-IMP-003 |
| `FR-UJI-21` | Skor charter 5 pilar | Total sesuai rumus; status sesuai ambang 85/70/50 | UAT-08, FR-CHT-002 |
| `FR-UJI-22` | Kirim laporan tanpa SOP/WI atau realisasi target | Ditolak `E-HSL-001`; setelah lengkap status `DIKIRIM` | UAT-10, FR-HSL-001 |
| `FR-UJI-23` | Verifikasi `KOREKSI` tanpa catatan | Ditolak `E-HSL-002` | UAT-11, FR-HSL-003 |
| `FR-UJI-24` | Verifikasi dengan komponen HARD & SOFT | `jenis_saving = CAMPURAN`; Net terverifikasi = Σ terverifikasi − biaya | UAT-12, FR-HSL-004 |
| `FR-UJI-25` | Ide ke-6 dalam setahun | Tidak mendapat poin ide; ide 1–5 mendapat poin | UAT-13, FR-POIN-004 |
| `FR-UJI-26` | Bagi poin tim: Ketua 3, Anggota 2 & 2, Ahli 1; poin tim 150 | Ketua **58**, Anggota 37 & 37, Ahli 18 | UAT-14, FR-POIN-003 |
| `FR-UJI-27` | Tukar hadiah lalu batalkan | Poin ditahan saat diajukan, kembali penuh saat batal, dipotong saat diserahkan | UAT-15, FR-POIN-007 |
| `FR-UJI-28` | Ekspor 16 kolom lalu unggah ke POJS (tab RSUP Group, status `Draft`) | Berhasil tanpa perbaikan manual | UAT-16, FR-REK-004 |
| `FR-UJI-29` | Ekspor dengan `ID KARYAWAN` duplikat bernama berbeda | Ditolak `E-REK-001` sebelum unduh | BR-708, FR-REK-004 |
| `FR-UJI-30` | Kirim ulang data POJS dengan versi sama `[GO-LIVE]` | Tidak ada baris ganda; status kirim tetap satu | UAT-20, FR-REK-007 |

---

## 8. Kepatuhan terhadap Keputusan `D-xx`

| Keputusan | Implementasi teknis | Status |
|---|---|---|
| **D-01** `Unit Usaha` wajib | kolom `master_karyawan.unit_usaha NOT NULL`; validasi baris `E-MK-006`; saran dari `master_departemen` (FR-MK-009) | `[TERPASANG]` |
| **D-02** `PERAN` CI otomatis + override | kolom `peran_ci`, `peran_ci_override`, `peran_ci_alasan` + constraint alasan; mesin aturan FR-REK-001 | kolom `[TERPASANG]`, mesin `[TERPASANG-SKEMA]` |
| **D-03** format `DATA PENDUKUNG` | FR-REK-005 (kolom `rekap_baris.data_pendukung`) | `[TERPASANG-SKEMA]` |
| **D-04** `CIS1-*` default POJS ber-cap | baris `CIS1-1`/`CIS1-2` di `master_kpi` dengan `formula_jenis = MIN_RASIO_CAP`, `ber_cap = true` | `[TERPASANG]` |
| **D-05** `NON1-2` & tanpa cap | `NON1-2` → `NILAI_PER100_CAP`; `CIA1-2`, `CIS2-4` → `RASIO_TANPA_CAP` + `ber_cap = false` (dijaga constraint) | `[TERPASANG]` |
| **D-06** `STATUS` internal | FR-KPI-005; tidak ada kolom pada struktur ekspor | spesifikasi |
| **D-07** Demo mulai bersih | tidak ada tabel/data E-SANTAN; migrasi E-SANTAN terpisah pada Tahap 2 | `[TERPASANG]` (tidak ada data impor) |
| **D-08** login demo | FR-AUTH-001 (PIN = 4 digit terakhir `id_karyawan`), sesi hash + cookie HttpOnly | `[TERPASANG]` (tabel), implementasi server menyusul |
| **D-09** siklus 1 Jan–30 Nov | `pengaturan_sistem` kunci `siklus.awal_bulan = 1`, `siklus.cutoff_bulan = 11` | `[TERPASANG]` |

---

## 9. Keterlacakan FR → PR

| FR | PR | BR |
|---|---|---|
| FR-AUTH-001…006 | PR-101 | BR-101, BR-106, BR-809 |
| FR-RBAC-001…005 | PR-102, PR-103 | BR-102, BR-103, BR-104, BR-105, BR-106 |
| FR-AUDIT-001…004 | PR-104 | BR-803, BR-804 |
| FR-SET-001…004 | PR-105 | BR-801, BR-306, BR-606, BR-706 |
| FR-MK-001…012 | PR-201 | BR-201…BR-208 |
| FR-MK-013 | PR-804 | BR-201, BR-203, BR-207, BR-208 |
| FR-KPI-001…005 | PR-202 (dipakai PR-801) | BR-209, BR-701, BR-704 |
| FR-IDE-001…005 | PR-301, PR-302, PR-303 | BR-301…BR-309 |
| FR-IMP-001…005 | PR-401, PR-402, PR-403, PR-404, PR-405 | BR-311…BR-319 |
| FR-CHT-001…003 | PR-501, PR-502 | BR-401…BR-405 |
| FR-AKH-001…004 | PR-503, PR-504, PR-505, PR-506 | BR-406…BR-410 |
| FR-HSL-001…005 | PR-601, PR-602 | BR-501…BR-507 |
| FR-POIN-001…008 | PR-701, PR-702, PR-703, PR-704, PR-705, PR-706 | BR-601…BR-611 |
| FR-REK-001…007 | PR-801, PR-802, PR-803 | BR-701…BR-713 |
| FR-DOK-001…002 | PR-106 | BR-808, BR-105, BR-104 |
| FR-NOTIF-001 | PR-107 | BR-802, BR-801, BR-317 |

Setiap `FR-xxx` merujuk ≥ 1 `PR-xxx` sesuai aturan keterlacakan BRD §0.

---

## 10. Catatan Implementasi & Risiko Teknis

1. **Akses database hanya dari server.** Karena RLS *default deny* dan hak `anon`/`authenticated` dicabut, komponen klien **tidak boleh** memanggil PostgREST langsung; seluruh akses lewat `/api` dengan `service_role` (kunci tidak pernah dikirim ke browser).
2. **Constraint trigger Σbobot bersifat deferred.** Perubahan bobot harus dilakukan dalam satu transaksi yang menyertakan seluruh baris PERAN terkait; jangan mengubah satu baris tanpa menyeimbangkan baris lain (COMMIT akan gagal `E-KPI-001`).
3. **`audit_trail` tumbuh cepat.** Siapkan paginasi & index (sudah tersedia 4 index); pertimbangkan partisi/arsip setelah > 10 juta baris.
4. **`aktif` adalah kolom generated.** Nilai berubah hanya lewat `status_karyawan`; jangan mencoba menulis kolom `aktif` langsung.
5. **IDEA CODE berpotensi tabrakan** bila dibuat dengan `count(*) + 1`; gunakan tabel nomor urut per (`tahun`, `dept`) dengan `on conflict` retry pada G2.
6. **Versi PowerShell pengembangan.** Lingkungan kerja saat ini memakai PowerShell 5.0 yang `ConvertTo-Json`-nya rusak untuk string panjang; helper migrasi karena itu membentuk JSON secara manual. Ini catatan perkakas, bukan bagian aplikasi.
7. **Belum ada data referensi unit.** `master_unit_usaha` dan `master_departemen` masih kosong; isi sebelum unggah master pertama agar saran `Unit Usaha` (D-01) berfungsi.

---

## 11. Riwayat Revisi

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.0 | 31 Des 2026 | Dokumen awal. Skema G1 terpasang (9 migrasi, 11 tabel, RLS default deny), FR-AUTH/RBAC/AUDIT/SET/MK/KPI lengkap, FR gelombang G2–G5 sebagai spesifikasi, 30 kriteria uji, 24 kode galat, matriks keterlacakan FR → PR. |
| 1.1 | 31 Des 2026 | **Skema G2 terpasang** (migrasi `09`…`14`: 12 tabel, 7 enum, 3 fungsi, RLS 23/23) → §2.4 dirampingkan, **§2.5 baru**, §4.1/§4.2 diperbarui. Label `[RENCANA-G2]` pada FR-IDE-001…005, FR-IMP-001…005, dan endpoint `/api/ide*` berubah menjadi `[TERPASANG-SKEMA]`; label baru didefinisikan di §0. Tidak ada perubahan isi aturan FR. |
| 1.2 | 31 Des 2026 | **Skema G3 terpasang** (migrasi `15`…`22`: 15 tabel, 11 enum, 2 fungsi, 3 ambang charter, RLS 38/38) → **§2.6 baru**, §2.4 tinggal G4–G5, §4.1/§4.2 diperbarui. Label FR-SET-004, FR-CHT-001…003, FR-AKH-001…004, FR-HSL-001…005 menjadi `[TERPASANG-SKEMA]`; label rencana bergeser ke `[RENCANA-G4]`…`[RENCANA-G5]`. Catatan: `charter_penilaian` tidak dibuat — skor panelis charter & akhir memakai `nilai_panelis`; `master_kriteria_akhir` dibiarkan kosong (dimuat dari sheet E-SANTAN). |
| 1.3 | 31 Des 2026 | **Skema G4 terpasang** (migrasi `23`…`28`: 6 tabel + view `v_saldo_poin`, 6 enum, 9 parameter `standar_poin`, RLS 44/44) → **§2.7 baru**, §2.4 tinggal G5, §4.1/§4.2 diperbarui. FR-POIN-001…008 menjadi `[TERPASANG-SKEMA]`; **§3.13 baru** (FR-DOK-001…002 untuk PR-106, FR-NOTIF-001 untuk PR-107) + baris keterlacakan §9. Catatan: poin ditahan/dipotong dibaca dari `penukaran_hadiah` (bukan baris `buku_poin`); kuota ide tetap di `pengaturan_sistem`. |
| 1.4 | 31 Des 2026 | **Skema G5 terpasang** (migrasi `29`…`32`: 5 tabel, 3 enum, idempotensi kirim, kolom generated `rekap_baris.status_internal`, RLS 49/49) → **§2.8 baru**, §2.4 kini menyatakan tidak ada tabel rencana tersisa, §4.1/§4.2 diperbarui. FR-REK-001…006 → `[TERPASANG-SKEMA]`; FR-REK-007 (kirim otomatis) dan FR-AUTH-006 / FR-MK-013 tetap `[RENCANA-GO-LIVE]`. Status dokumen: **seluruh skema G1–G5 selesai**; sisa pekerjaan adalah server `/api` + UI. |
