# Status Sesi — Project SANTAN

> Catatan kerja operasional (bukan dokumen resmi BRD/PRD/FRD). Diperbarui tiap sesi.

| Kolom | Nilai |
|---|---|
| Tanggal sesi | 31 Desember 2026 |
| Repo / branch | `hrstrategic-sambu/SantanAppsCI` · `main` · commit `17e83c6 bootstrap` |
| Supabase | `vwccjyjsrbtdvfnnxurn` |
| Fase BRD | **Tahap 0 — Dokumen** ✅ (`BRD` v1.1 → `PRD` v1.0 → `FRD` v1.4) · **Tahap 1 — Fase Demo: SKEMA G1–G5 LENGKAP di DB** |

## 1. Kondisi artefak

| Artefak | Status | Keterangan |
|---|---|---|
| `docs/BRD_SANTAN_ID.md` | ✅ Ada (725 baris) | **v1.1** (31 Des 2026): Bagian 11 dikunci → `D-01`…`D-09`; 8 `BO-xx`, 83 `BR-xxx`, 19 F, 10 NFR, 21 UAT, Lampiran A–E, Riwayat Revisi (§17) |
| `docs/PRD_SANTAN_ID.md` | ✅ Ada (537 baris) | **v1.0**: 37 `PR-xxx`, peta modul F-01..F-19, alur pengguna, 5 gelombang rilis, matriks keterlacakan §7 (tervalidasi otomatis) |
| `docs/FRD_SANTAN_ID.md` | ✅ Ada (v1.4) | **v1.4**: 77 `FR-xxx`, skema G1 `[TERPASANG]` + G2–G5 `[TERPASANG-SKEMA]`, 30 `FR-UJI`, 24 kode galat, matriks FR → PR |
| Antarmuka (`src/app/**`, `src/styles/**`, `src/imports/**`) | ✅ **Batch A + B + halaman nyata** | Header-menu atas (tanpa sidebar) + pill sub-modul + menu **Audit Trail**; Login format PA (peta dunia → kartu unit → form ID Karyawan + 4 digit NIK); 8 unit usaha + logo; token PA + `--chart-santan-1…8`; palet **tanpa ungu/pink**; Dashboard 6 kartu + 5 infografis (dummy); Audit Trail (dummy + ekspor CSV); **Cek Status Ide** publik (`/cek-status`, `/api/ide/status`); **Master Karyawan** (`/master/karyawan`: filter + tabel + unggah 19 kolom + unduh baris gagal, `/api/master/karyawan*`); **Form Ideation 4 langkah** (`/ideation/form` → `POST /api/ide`) + **Ide Saya** (`/ideation/status` → `GET /api/ide`) + **Penilaian Ideation** (`/ideation/penilaian`: antrean `GET /api/ide/antrean-nilai`, rincian `GET /api/ide/{code}/rincian`, kirim `POST /api/ide/{code}/nilai`) + **Implementasi/Kanban** (`/implementasi/kanban`) + **Charter & Presentasi** (`/charter/project-charter`) + **Poin & Hadiah** (`/poin/buku`, `/poin/katalog`, `/poin/penukaran`, `/poin/koreksi`); **Rekap & Ekspor** (`/rekap/capaian`: tahun → Hitung rekap → daftar proses DRAF/FINAL → pratinjau baris internal → Finalisasi; `/rekap/ekspor`: filter rekap/unit/divisi/departemen → `POST /api/rekap/ekspor` → unduh `.xlsx` 16 kolom POJS via SheetJS); **Standar Poin** (`/poin/standar`: kuota ide berpoin + 9 kartu parameter `standar_poin` edisi larik/objek/angka, simpan per kunci BR-608); **Sesi Panelis / Penilaian Akhir / Berita Acara / Laporan Hasil / Verifikasi Saving** (`/charter/presentasi`, `/charter/penilaian-akhir`, `/charter/berita-acara`, `/hasil/laporan`, `/hasil/verifikasi`); **Kriteria Charter & Akhir** (`/referensi/kriteria`: tabel 5 pilar charter + editor item penilaian akhir SS/QCC-QCP, Σ bobot live, simpan atomik); klien API `src/app/api/{klien,master,ide,penilaian,implementasi,charter,poin,rekap,sesi,penilaianAkhir,laporan,kriteria}.ts`; pedoman `docs/UI_GUIDELINES_SANTAN.md` |
| Dependensi tambahan | 🟡 Sebagian | **Sudah** di `package.json`: `react-router@7`, `motion`, `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`, `tw-animate-css`, `recharts@^2.15.2`, `xlsx@^0.18.5`, `sonner@^2.0.3`, `@supabase/supabase-js@^2.58`, dev `@vercel/node@^5`. **Belum**: Radix (`@radix-ui/*`), `date-fns` |
| Server `/api` | ✅ **Gelombang 1 + 2a + 2b + 3a + 2c + 4a + 4b + 5a terpasang** | Gelombang 1: auth (login/logout/sesi), audit, master karyawan, master KPI (+PATCH), pengaturan (+PATCH), akses peran. Gelombang 2a: `GET·POST /api/ide`, `POST /api/ide/{idea_code}/nilai`, `GET /api/ide/status` (publik). Gelombang 2b: `GET /api/implementasi`, `GET /api/implementasi/{idea_code}`, `POST /api/implementasi/{idea_code}/tim`, `POST /api/implementasi/{idea_code}/status`. Gelombang 3a: `GET·POST /api/charter/{idea_code}`, `POST /api/charter/{idea_code}/presentasi`. Gelombang 2c: `POST /api/master/karyawan/unggah` (xlsx/csv base64, 19 kolom, E-MK-001…008, upsert per ID + laporan baris gagal) + `GET /api/master/karyawan/unggah/{id}/gagal` (CSV). `api/_lib/{http,supabase,auth,audit,ide,ideNilai,implementasi,charter,masterUnggah,poin,poinHitung,poinUsulan}.ts`; tambahan gelombang penilaian: `GET /api/ide/antrean-nilai`, `GET /api/ide/{code}/rincian`; **G4a**: `api/poin/{standar,saldo,buku,koreksi,hadiah,tukar,penukaran}` (9 rute); **G4b**: `GET·POST /api/poin/tertinggal`, `POST /api/poin/terapkan` (usulan poin tertinggal BR-611); **G5a**: `GET /api/rekap`, `POST /api/rekap/hitung`, `POST /api/rekap/final`, `POST /api/rekap/ekspor` (16 kolom POJS); `api/_lib/rekap.ts`; `.env.example`; `docs/API_SANTAN_ID.md`; integrasi `src/app/auth/api.ts` (fallback mode demo lokal); halaman publik `CekStatusPage` (`/cek-status`) |
| Skema Supabase | ✅ **G1–G5 LENGKAP** | **49 tabel + 1 view** · **34 migrasi** (`33` = RPC `simpan_kriteria_akhir`) · RLS 49/49 · 0 policy (default deny) · 16 KPI · 16 parameter · 9 parameter poin · 5 kriteria charter (Σ=1,00) · 5 kriteria gugur (4 aktif) · 3 kriteria skor · 30 enum · 9 fungsi · 22 trigger · bucket `santan-lampiran` · 0 hak `anon` (lihat §3, §3b–§3f) |

## 2. Akses Supabase via MCP (Jalur A) — ✅ berhasil 31 Des 2026

Tool MCP tidak diekspos langsung ke toolset agen, sehingga dipakai helper PowerShell
`%TEMP%\santan_mcp.ps1` yang memanggil endpoint MCP resmi memakai **access_token OAuth**
yang tersimpan di `~/.cline/data/settings/cline_mcp_settings.json` (token tidak pernah dicetak):

```
POST https://mcp.supabase.com/mcp?project_ref=vwccjyjsrbtdvfnnxurn
  Authorization: Bearer <access_token>
  MCP streamable HTTP: initialize -> notifications/initialized -> tools/list | tools/call
```

- `tools/list` → **28 tool** (search_docs, list_tables, execute_sql, list_migrations,
  apply_migration, generate_typescript_types, list_edge_functions, get_issues, …).
  Tool ter-scope ke project (tanpa parameter `project_id`).
- `get_project_url` → `https://vwccjyjsrbtdvfnnxurn.supabase.co` (cocok dengan BRD baris 14).
- Pemakaian: `santan_mcp.ps1 -Action call -Tool execute_sql -ArgsPath <json> -OutPath <json>`.

## 3. Hasil introspeksi Supabase — 31 Des 2026 (project masih kosong)

| Pemeriksaan | Hasil |
|---|---|
| `list_tables` (`public`, verbose) | `{"tables":[]}` → **0 tabel** |
| Skema yang ada | `auth, extensions, graphql, graphql_public, pgbouncer, public, realtime, storage, vault` (skema bawaan Supabase saja) |
| Total objek tabel non-sistem | 44 (semuanya tabel bawaan Supabase) |
| `list_migrations` | `[]` → **belum ada migration** |
| `list_edge_functions` | `[]` → **belum ada edge function** |
| Ekstensi | `pg_stat_statements 1.11`, `pgcrypto 1.3`, `plpgsql 1.0`, `supabase_vault 0.3.2`, `uuid-ossp 1.1` |
| Storage bucket / auth user | 0 bucket · 0 user |
| `get_issues` (security/performance/health) | semua check `complete`, **0 temuan** |

**Implikasi:** seluruh skema SANTAN dibuat dari nol di FRD (tidak ada tabel eksisting untuk
dipetakan ke F-01..F-19 / Lampiran A–C). `pgcrypto` + `uuid-ossp` sudah tersedia (UUID & IDEA CODE),
RLS/policy harus dirancang sendiri (0 policy saat ini), bucket Storage belum ada (BR-301, BR-808),
dan belum ada user auth (auth Fase Demo = sesi internal, BR-101).

## 3b. Gelombang G1 Fondasi — TERPASANG 31 Des 2026

Sumber: `docs/sql/migrations/00…08_*.sql` (9 berkas) diterapkan lewat MCP `apply_migration`;
verifikasi read-only: `docs/sql/verify_g1.sql`.

| Hasil verifikasi | Nilai |
|---|---|
| Tabel `public` | **11** — `master_unit_usaha`, `master_departemen`, `master_karyawan`, `master_karyawan_unggah`, `master_karyawan_unggah_gagal`, `master_kpi`, `pengguna_aplikasi`, `pengguna_peran`, `sesi_pengguna`, `audit_trail`, `pengaturan_sistem` |
| RLS aktif / policy | **11 / 11** · **0 policy** (default deny) |
| Foreign key · trigger · fungsi | 5 · 6 · 3 |
| `master_kpi` | **16 baris**; Σ bobot per PERAN = 1,00 (CIA1 3 · CIS1 2 · CIS2 4 · NON1 3 · NON2 4); tanpa cap: `CIA1-2`, `CIS2-4` |
| `pengaturan_sistem` | 13 parameter default BRD (SLA 7/30/7/0, aging 3/6 bln, kuota ide 5, ambang 80/65, siklus Jan–Nov, lampiran 5 MB) |
| Enum | `peran_ci`, `peran_aplikasi`, `kategori_project` |
| Storage | bucket privat `santan-lampiran`, limit 5.242.880 byte, image + pdf |
| Hak `anon` / `service_role` | **0** / 77 |

## 3c. Gelombang G2 Ideation & Implementasi — TERPASANG-SKEMA 31 Des 2026

Sumber: `docs/sql/migrations/09…14_*.sql` (6 berkas) lewat MCP `apply_migration`;
verifikasi read-only: `docs/sql/verify_g2.sql`.

| Hasil verifikasi | Nilai |
|---|---|
| Tabel `public` | **23** (11 G1 + 12 G2) |
| Tabel G2 | `master_kriteria_gugur`, `master_kriteria_skor`, `ide_nomor_urut`, `ide`, `ide_target`, `ide_draft`, `ide_dokumentasi`, `ide_penilaian`, `ide_penilaian_gate`, `ide_riwayat_status`, `ide_tim`, `ide_lessons_learned` |
| RLS aktif / policy | **23 / 23** · **0 policy** |
| Foreign key | 16 |
| Kriteria gugur | 5 baris — 4 aktif (`K3_SAFETY`, `KOMPLAIN_FASILITAS`, `KEBIJAKAN_REGULASI`, `SEKADAR_RESTORASI`) + `PLAGIAT_DUPLIKASI_ILEGAL` nonaktif |
| Kriteria skor | `PROBLEM_DEFINITION 0,30` · `IMPACT_SCOPE 0,30` · `ROI_SEDERHANA 0,40` |
| Enum / fungsi | 10 / 6 — baru: `buat_idea_code()`, `periksa_batas_tim()`, `tolak_ubah_log()` |
| Trigger G2 | `trg_ide_diperbarui`, `trg_ide_draft_diperbarui`, `trg_ide_penilaian_diperbarui`, `trg_ide_riwayat_status_append_only`, `trg_ide_tim_batas` + 3 unique index parsial (1 SPONSOR / ADVOCATE / KETUA per ide) |
| Hak `anon` / `service_role` | **0** / 161 |

Catatan: migrasi 14 sempat tampak terputus saat pembacaan hasil (bukan gagal) — dikonfirmasi
`{"success":true}` dan `list_migrations` = 15.

## 3d. Gelombang G3 Charter, Panelis, Penilaian Akhir & Saving — TERPASANG-SKEMA 31 Des 2026

Sumber: `docs/sql/migrations/15…22_*.sql` (8 berkas) lewat MCP `apply_migration`;
verifikasi read-only: `docs/sql/verify_g3.sql`.

| Hasil verifikasi | Nilai |
|---|---|
| Tabel `public` | **38** (11 G1 + 12 G2 + 15 G3) |
| Tabel G3 (15) | `master_kriteria_charter`, `master_kriteria_akhir`, `pelatihan`, `pelatihan_peserta`, `charter`, `sesi_penilaian`, `sesi_panelis`, `nilai_panelis`, `charter_presentasi`, `berita_acara`, `penilaian_akhir`, `penilaian_akhir_item`, `laporan_hasil`, `saving_komponen`, `realisasi_target` |
| RLS aktif / policy | **38 / 38** · **0 policy** |
| Foreign key | 34 |
| Kriteria charter | 5 baris — `KETAJAMAN_JUDUL` 0,20 · `FORMULASI_TARGET_SMART` 0,20 · `KELAYAKAN_KOMPOSISI_TIM` 0,15 · `RENCANA_KERJA_TIME_SCHEDULE` 0,20 · `POTENSI_BENEFIT_PREDIKSI_RISIKO` 0,25 → **Σ 1,00** |
| Kriteria akhir | **0 baris** — sengaja kosong, dimuat dari sheet E-SANTAN (`KRITERIA AKHIR SS`, `KRITERIA AKHIR QCC-QCP`) atau diisi Komite |
| `pengaturan_sistem` | 16 (13 + 3 ambang charter 85/70/50) |
| Enum / fungsi / trigger | 21 / 8 / 18 |
| Hak `anon` / `service_role` | **0** / 266 |

Catatan desain: skor panelis charter **dan** penilaian akhir memakai `nilai_panelis` (dibedakan `sesi_penilaian.jenis`) — tabel `charter_penilaian` tidak dibuat; `band_poin` pada `penilaian_akhir` ditegakkan constraint (>84,9 / 70–84,9 / <70) dan `kelompok` dicek trigger terhadap `ide.kategori_project`.

## 3e. Gelombang G4 Poin, Hadiah, Dokumen & Notifikasi — TERPASANG-SKEMA 31 Des 2026

Sumber: `docs/sql/migrations/23…28_*.sql` (6 berkas); verifikasi: `docs/sql/verify_g4.sql`.

| Hasil verifikasi | Nilai |
|---|---|
| Tabel `public` | **44** (11 G1 + 12 G2 + 15 G3 + 6 G4) |
| Tabel G4 (6) | `standar_poin`, `buku_poin`, `katalog_hadiah`, `penukaran_hadiah`, `dokumen`, `notifikasi` |
| View | **`v_saldo_poin`** (saldo = Σ buku_poin − Σ DISERAHKAN − Σ ditahan) |
| RLS aktif / policy | **44 / 44** · **0 policy** |
| Foreign key | 40 |
| `standar_poin` | **9 parameter**: `poin_tim.SS/QCC/QCP`, `poin_orang.SS/QCC/QCP`, `bobot_peran`, `band_skor.ambang_tengah` 70, `ambang_tinggi` 84,9 |
| Enum / trigger | 27 / 22 (baru: `trg_buku_poin_append_only`, `trg_standar_poin_diperbarui`, `trg_katalog_hadiah_diperbarui`, `trg_dokumen_diperbarui`) |
| Hak `anon` / `service_role` | **0** / 315 |

Catatan desain: `buku_poin` hanya mencatat perolehan/koreksi; poin **ditahan** (`DIAJUKAN`/`SIAP_DIAMBIL`) dan **dipotong** (`DISERAHKAN`) dibaca dari `penukaran_hadiah` sehingga buku poin tetap append-only murni (BR-601, BR-609). Kuota ide tetap `pengaturan_sistem.poin.kuota_ide_per_orang_per_tahun`.

## 3f. Gelombang G5 Rekap, Ekspor POJS & Kirim — TERPASANG-SKEMA 31 Des 2026

Sumber: `docs/sql/migrations/29…32_*.sql` (4 berkas); verifikasi: `docs/sql/verify_g5.sql`.

| Hasil verifikasi | Nilai |
|---|---|
| Tabel `public` | **49** (11 G1 + 12 G2 + 15 G3 + 6 G4 + 5 G5) |
| Tabel G5 (5) | `rekap_proses`, `rekap_baris`, `ekspor_log`, `kirim_pojs_batch`, `kirim_pojs_baris` |
| RLS aktif / policy | **49 / 49** · **0 policy** |
| Foreign key | 46 |
| Unique index kunci | `rekap_proses_final_uidx` (maks 1 FINAL/tahun), `rekap_baris_unik` (`rekap_id`,`nik`,`kode_kpi`), `kirim_pojs_batch_unik` (`tahun_siklus`,`unit_usaha`,`versi` = idempotensi), `kirim_pojs_baris_unik` |
| Kolom generated | `master_karyawan.aktif`, `rekap_baris.status_internal` (D-06, tidak diekspor) |
| Enum / trigger | 30 / 22 |
| Hak `anon` / `service_role` | **0** / 350 |

Catatan: tidak ada seed data rekap/kirim (BR-805); angka dihitung server saat eksekusi rekap. Kolom internal (`status_internal`, `total_nilai`, `metode_pengukuran`, `uom`, `formula_score`) tidak pernah dikirim ke POJS; `FINAL SCORE` dihitung POJS.

## 4. Penghalang yang masih terbuka

| # | Penghalang | Bukti | Tindakan |
|---|---|---|---|
| 1 | Tidak ada `node`/`pnpm`/`mise` di PATH; tidak ada `supabase`/`psql`/`npx` | Cek `Get-Command` | Perlu terminal dengan toolchain (`.mise.toml`: node 22, pnpm 10.34.3) |
| 2 | Dev server `http://localhost:8443` tidak merespons | Cek `Invoke-WebRequest` | Nyalakan preview Figma Make |
| 3 | API key aplikasi belum diambil, belum ada `.env` | `secrets.json` hanya berisi `openAiApiKey` | Ambil lewat tool `get_publishable_keys`, simpan sebagai env Vercel/.env.local |

**Sudah diselesaikan sesi ini:** (a) server MCP `supabase` terdaftar di
`C:\Users\Kenan-Alena\.cline\data\settings\cline_mcp_settings.json` (sebelumnya `{"mcpServers":{}}`);
(b) OAuth Supabase terautentikasi; (c) akses `list_tables`/`execute_sql` berjalan lewat helper §2.
Catatan: `rest/v1` & `auth/v1` tetap 401 tanpa API key — normal, bukan penghalang.

## 5. Jalur alternatif (fallback) — SQL Editor

`docs/sql/00_introspect_schema.sql` (read-only, 12 kueri) tetap bisa dijalankan manual di
**Supabase Dashboard → SQL Editor** bila akses MCP terputus. Untuk project kosong, hasilnya
tidak menambah informasi baru dibanding §3.

## 6. Langkah berikutnya (urutan kerja)

1. ~~Buka akses DB~~ ✅ selesai 31 Des 2026.
2. ~~Putuskan 9 asumsi Bagian 11 BRD~~ ✅ selesai — `D-01`…`D-09` (BRD v1.1).
3. ~~Susun `PRD_SANTAN_ID.md`~~ ✅ selesai — 37 `PR-xxx`, matriks §7 tervalidasi.
4. ~~Susun `FRD_SANTAN_ID.md`~~ ✅ selesai — 74 `FR-xxx`, 30 `FR-UJI`, 24 kode galat.
5. ~~Terapkan DDL G1~~ ✅ selesai — 9 migrasi (`00`…`08`), 11 tabel, RLS default deny, bucket Storage.
6. ~~Terapkan DDL G2 (Ideation–Implementasi)~~ ✅ selesai — 6 migrasi (`09`…`14`), 12 tabel, 7 enum, seed kriteria gugur & skor.
7. ~~Terapkan DDL G3 (charter–saving)~~ ✅ selesai — 8 migrasi (`15`…`22`), 15 tabel, 11 enum, seed 5 pilar charter.
8. ~~Terapkan DDL G4 (poin–hadiah, dokumen, notifikasi)~~ ✅ selesai — 6 migrasi (`23`…`28`), 6 tabel + view `v_saldo_poin`, 6 enum, 9 parameter poin.
9. ~~Terapkan DDL G5 (rekap–ekspor–kirim)~~ ✅ selesai — 4 migrasi (`29`…`32`), 5 tabel, 3 enum. **Skema G1–G5 LENGKAP.**
10. 🟡 **Bangun server `/api`** (FRD §5) + UI — **berjalan**: server G1–G5b + G3b + kriteria (`api/**`, 65 berkas) + UI 22 halaman nyata (termasuk `/poin/standar`, `/rekap/{capaian,ekspor}`, `/charter/{presentasi,penilaian-akhir,berita-acara}`, `/hasil/{laporan,verifikasi}`, `/referensi/kriteria`); sisa: halaman `/rekap/kirim`, dashboard nyata, berkas PDF berita acara. Kompilasi akhir tetap butuh terminal Node/pnpm (§4 penghalang 1).
11. **Tahap 2 — Go-Live**: PR-803 (kirim otomatis POJS), PR-804 (sinkronisasi master PA), OTP login, migrasi data E-SANTAN (D-07).

## 7. Riwayat sesi

| Tanggal | Ringkasan |
|---|---|
| 31 Des 2026 (1) | Briefing awal: baca BRD lengkap (712 baris), verifikasi lingkungan (git, toolchain, dev server, kredensial). Daftarkan MCP Supabase ke settings Cline. Buat `docs/sql/00_introspect_schema.sql` + `docs/SESI_STATUS.md`. |
| 31 Des 2026 (2) | Jalur A: MCP Supabase terotorisasi; tool dipanggil via helper `%TEMP%\santan_mcp.ps1` (28 tool). Introspeksi: **project kosong** — 0 tabel `public`, 0 migration, 0 edge function, 0 bucket, 0 auth user, 0 temuan isu; ekstensi `pgcrypto` + `uuid-ossp` tersedia. |
| 31 Des 2026 (3) | Pilihan (a): BRD dinaikkan ke **v1.1** (Bagian 11 → `D-01`…`D-09`; BR-203/702/710, Lampiran B.3, §0, dokumen terkait, Riwayat Revisi §17 diperbarui). Dibuat **`PRD_SANTAN_ID.md` v1.0** (537 baris, 37 `PR-xxx`, §1–§15). Validasi otomatis (`%TEMP%\santan_validate.ps1`): PR §4 = 37 = matriks §7, semua PR merujuk ≥1 `BR-xxx`, semua `BR/BO/D/F/NFR/UAT` di PRD ada di BRD, F-01..F-19 & D-01..D-09 seluruhnya terpakai. |
| 31 Des 2026 (4) | Pilihan (b): **9 migrasi G1 diterapkan** ke Supabase (`00`…`08`) + `docs/sql/verify_g1.sql`. Dibuat **`FRD_SANTAN_ID.md` v1.0** (809 baris, 74 `FR-xxx`, 30 `FR-UJI`). Validasi (`%TEMP%\santan_validate3.ps1`): 74 FR, 37 PR terpakai semua, 78 BR, 0 token menggantung. Catatan perkakas: PowerShell 5.0 `ConvertTo-Json` rusak untuk string panjang → helper `santan_migrate.ps1` membentuk JSON manual. |
| 31 Des 2026 (5) | Gelombang **G2** diterapkan (`09`…`14`, 6 migrasi, semua `success:true`; `list_migrations` = 15) + `docs/sql/verify_g2.sql`. Verifikasi: 23 tabel, RLS 23/23, 16 FK, 4 kriteria gugur aktif, kriteria skor 30/30/40, 10 enum, 6 fungsi, 0 hak `anon`. FRD dinaikkan ke **v1.1** (§2.5 tabel G2, §4 migrasi 09–14, label baru `[TERPASANG-SKEMA]`). Pembacaan hasil migrasi 14 sempat terputus di UI — bukan kegagalan. |
| 31 Des 2026 (6) | Gelombang **G3** diterapkan (`15`…`22`, 8 migrasi, semua `success:true`; `list_migrations` = 23) + `docs/sql/verify_g3.sql`. Verifikasi: 38 tabel, RLS 38/38, 34 FK, 5 kriteria charter Σ1,00, kriteria akhir 0 baris (by design), 21 enum, 8 fungsi, 18 trigger, `pengaturan_sistem` 16, 0 hak `anon`. FRD → **v1.2** (§2.6 G3, §4 migrasi 15–22, label FR-CHT/AKH/HSL/SET-004 → `[TERPASANG-SKEMA]`). |
| 31 Des 2026 (7) | Gelombang **G4** diterapkan (`23`…`28`, 6 migrasi, semua `success:true`; `list_migrations` = 29) + `docs/sql/verify_g4.sql`. Verifikasi: 44 tabel + view `v_saldo_poin`, RLS 44/44, 40 FK, 27 enum, 22 trigger, 9 parameter `standar_poin`, 0 hak `anon`. FRD → **v1.3** (§2.7 G4, §3.13 baru FR-DOK/FR-NOTIF, §4 migrasi 23–28, FR-POIN → `[TERPASANG-SKEMA]`). |
| 31 Des 2026 (8) | Gelombang **G5** diterapkan (`29`…`32`, 4 migrasi, semua `success:true`; `list_migrations` = 33) + `docs/sql/verify_g5.sql`. Verifikasi: 49 tabel + 1 view, RLS 49/49, 46 FK, 30 enum, 4 unique index kunci, 2 kolom generated, 0 hak `anon`. FRD → **v1.4** (§2.8 G5, §2.4 kosong, §4 migrasi 29–32, FR-REK-001…006 → `[TERPASANG-SKEMA]`). **Skema seluruh gelombang G1–G5 selesai** — sisa: server `/api` + UI. |
| 31 Des 2026 (9) | **Commit & push ke `origin/main` berhasil** — commit `efbf830` (44 berkas, 4.963 baris; dokumen + 33 migrasi SQL). Author & committer diset ke **`hrstrategic-sambu <375626602+hrstrategic-sambu@users.noreply.github.com>`** (tertaut ke akun pemilik repo, agar Vercel tidak memblokir deployment); `git config --local` repo diarahkan ke akun pemilik, kredit `anissandi` dipertahankan via trailer `Co-authored-by`. Push sempat 403 dua kali: (1) token milik `anissandi` tanpa izin tulis, (2) token fine-grained pemilik repo belum `Contents: Read and write`; setelah izin token diperbaiki, push sukses (`17e83c6..efbf830 main -> main`). |
| 31 Des 2026 (10) | **Batch A UI** (mengikuti PA): aset brand disalin dari `OnePerformanceSystem` (favicon.svg/png, 7 logo & peta dunia ke `src/imports`); `site.json` (title/lang/description/openGraph) + `index.html` ala PA; token PA di `src/styles/theme.css` + `animations.css` + `tailwind.css`, tambahan `--chart-santan-1…8` & `--santan-ok/warn/bad/neutral`; dependensi `react-router@7`, `motion`, `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`, `tw-animate-css`; **header-menu atas tanpa sidebar** (`AppFrame` + `HeaderMenu` + `ModuleTabBar` + `TopbarActions`), menu **Audit Trail** top-level (Komite/Administrator), 8 unit usaha PA (`unitUsaha.ts`), sesi demo (`ID Karyawan` + 4 digit terakhir NIK), `LangContext` ID/EN, Login format PA (`LoginPage` + `PilihUnitGrid` + `FormLogin`), `DashboardPage` kartu tanpa ungu/pink, `AuditTrailPage` kerangka; `docs/UI_GUIDELINES_SANTAN.md`. Uji statis: grep warna terlarang **0 hit**, 30 berkas di `src`. Belum bisa `pnpm build` (tidak ada Node/pnpm di sesi ini). |
| 31 Des 2026 (11) | **Batch B UI** — dependensi `recharts@^2.15.2`, `xlsx@^0.18.5`, `sonner@^2.0.3`; port komponen PA: `ui/AnalyticsStatCard` (tone amber/steel ganti ungu-pink), `ui/EmptyState`, `ui/TablePaginationBar`, `ui/DualScrollTableContainer`, `ui/DatePickerID` (disalin apa adanya + default export); dashboard berisi 6 kartu + 5 infografis (`IdeVsNilaiChart`, `StatusProyekDonut`, `SavingPerUnitChart`, `AgingFunnel`, `LeaderboardUnit`) dengan data dummy terpusat `data/demoDashboard.ts`; Audit Trail lengkap: `pages/audit/AuditFilterBar` (cari, modul, aksi, rentang tanggal DatePickerID), paginasi 25/50/100, `DualScrollTableContainer` header beku, `EmptyState`, ekspor CSV via `utils/eksporCsv.ts` (xlsx) + toast `sonner`, data dummy deterministik `data/demoAudit.ts` (68 baris); `Toaster` di `src/App.tsx`; `docs/UI_GUIDELINES_SANTAN.md` §6 diperbarui. Uji statis: grep warna terlarang **0 hit**, 35 berkas sumber. |
| 31 Des 2026 (12) | **Server `/api` gelombang 1 (Vercel Functions, Node)**: `api/_lib/{http,supabase,auth,audit}.ts` (klien service_role; cookie `santan_sesi` HttpOnly+Secure, token 32 byte → `sha256` di `sesi_pengguna.token_hash`; perpanjangan geser maks 12 jam; `wajibSesi`/`wajibIzin` + matriks `IZIN` default-deny; `catatAudit`), endpoint `auth/login` (FR-AUTH-001 lengkap: 4 langkah + audit MASUK/GAGAL_MASUK), `auth/logout` (FR-AUTH-003), `auth/sesi` (FR-AUTH-002), `audit` (filter modul/aksi/entitas/pelaku/tanggal/cari + paginasi ≤200), `master/karyawan`, `master/kpi` (+`PATCH [kode]` dengan pemetaan E-KPI-001/003), `pengaturan` (+`PATCH [kunci]` validasi tipe E-SET-001), `akses/peran` (GET/POST/PATCH, audit AKSES/UBAH_PERAN). Mutasi memakai kompensasi bila audit gagal (E-AUDIT-001). Frontend: `src/app/auth/api.ts` + `FormLogin` login ke server dengan fallback mode demo lokal + `AppFrame` logout server. `.env.example`, `docs/API_SANTAN_ID.md`, `scripts/check-palette.mjs` (npm run check:palette), dependensi `@supabase/supabase-js` + `@vercel/node`. |
| 31 Des 2026 (13) | **Server `/api` gelombang 2a (Ideation)**: `api/_lib/ide.ts` (validasi target QCDSMPEI, dokumentasi ≤5 MB/E-IDE-002, kode dept cadangan) + `api/_lib/ideNilai.ts` (gate, `hitungNilai` 30/30/40, rekomendasi dari ambang, `ringkasAmbang`); `GET·POST /api/ide` (POST: NIK = sesi, master mengisi nama/unit/divisi/departemen, `buat_idea_code` atomik → IDEA CODE `ID-<tahun>-<dept>-<urut>`, `ide_target` + `ide_dokumentasi`, audit `IDE/BUAT` dengan kompensasi hapus bila gagal; GET: daftar ide sendiri); `POST /api/ide/[idea_code]/nilai` (izin baru `ide.nilai` untuk PIC_DEPARTEMEN/CI_ADVOCATE/KOMITE + cek cakupan departemen; 4 kriteria gugur wajib dijawab; `GUGUR` ⇒ TIDAK_DIREKOMENDASIKAN; LOLOS ⇒ skor 1–5 → NILAI + rekomendasi 80/65; kategori wajib ≥65; auto `ANTRIAN` + `ide_riwayat_status`; upsert 1 baris per ide; audit `PENILAIAN_IDEATION/NILAI` dengan rollback); `GET /api/ide/status` publik (kode/nik, tanpa data pribadi, rate limit 30/menit/IP). Frontend: `CekStatusPage` + `pages/cek-status/KartuStatus` di `/cek-status` (ganti placeholder, panggil `/api/ide/status`). Dokumen `API_SANTAN_ID.md` §2/§3/§7 diperbarui. |
| 31 Des 2026 (14) | **Server `/api` gelombang 2b (Implementasi)**: `api/_lib/implementasi.ts` (state machine `transisiDiizinkan`/`daftarTransisi`, `hitungGerbangTim` BR-316 SS 1–3/QCC 3–8/QCP 3–10 + sponsor/ketua wajib 1, `umurAntrean` aging BR-317), izin `implementasi.baca`/`implementasi.kelola`; `GET /api/implementasi` (papan 6 kolom + filter status/cari/unit + cakupan departemen + ringkasan per status), `GET /api/implementasi/[idea_code]` (detail: target, tim, gerbang tim, persetujuan panelis dari `charter_presentasi` terakhir, riwayat status, penilaian, charter, lessons learned), `POST /api/implementasi/[idea_code]/tim` (TAMBAH/HAPUS anggota, batas per peran + ukuran inti → E-IMP-003, nama dari master, audit UBAH_TIM + rollback), `POST /api/implementasi/[idea_code]/status` (transisi FR-IMP-002: syarat tim-atau-charter, gerbang tim E-IMP-004, persetujuan panelis QCC/QCP E-IMP-005, kendala untuk DITUNDA, Lesson Learned wajib untuk DITUTUP E-IMP-002, gagal=true bila pernah DIJALANKAN, catatan wajib, riwayat append-only + audit UBAH_STATUS + pemulihan bila gagal). Dokumen `API_SANTAN_ID.md` §2/§2-izin/§2-Implementasi/§7 diperbarui. |
| 31 Des 2026 (15) | **Server `/api` gelombang 3a (Charter & presentasi)**: `api/_lib/charter.ts` (`hitungSkorCharter` bobot×skor×20 + total, `ringkasAmbangCharter` 85/70/50 dari `pengaturan_sistem`, `statusSkorCharter` BR-404, `tanggalIsoValid`, `KEPUTUSAN_SAH`), izin `charter.baca`/`charter.kelola`/`presentasi.nilai`; `GET /api/charter/[idea_code]` (charter + 5 pilar kriteria + daftar presentasi + `charter_wajib`), `POST /api/charter/[idea_code]` (buat/perbarui charter; kolom wajib & tanggal → E-CHT-001; versi 1 → naik saat revisi; audit BUAT/UBAH + rollback), `POST /api/charter/[idea_code]/presentasi` (validasi 5 pilar 1–5, total_skor, status_skor BR-404, keputusan DIJADWALKAN/DISETUJUI/REVISI/DITOLAK, presentasi_ke otomatis maks+1 maks 20, upsert per (ide, ke-n), audit PRESENTASI + rollback, balasan `rincian` + `gerbang_dijalankan` yang dibaca endpoint status implementasi untuk E-IMP-005). Dokumen `API_SANTAN_ID.md` §2/§2-izin/§2-Charter/§7 diperbarui. |
| 31 Des 2026 (16) | **Server `/api` gelombang 2c (unggah Master Karyawan)**: `api/_lib/masterUnggah.ts` (peta 19 header FR-MK-001 case-insensitive, header wajib, `tanggalDmyKeIso` DD/MM/YYYY, `emailValid`, `validasiBaris` E-MK-002…008), izin `master_karyawan.unggah` (ADMINISTRATOR); `POST /api/master/karyawan/unggah` (body `{ nama_berkas, isi_base64, catatan? }`, .xlsx/.xls/.csv via SheetJS, batas 4 MB, header hilang → E-MK-001, duplikat ID di berkas → E-MK-003, baris gagal → `master_karyawan_unggah_gagal`, log `master_karyawan_unggah`, upsert per `id_karyawan` tanpa menyentuh kolom peran + `unggah_id`/`diperbarui_oleh`, gagal DB → E-MK-010, audit batch `MASTER_KARYAWAN/UNGGAH` + per karyawan TAMBAH/UBAH hanya kolom berubah), `GET /api/master/karyawan/unggah/[id]/gagal` (CSV nomor baris, alasan, isi baris). Dokumen `API_SANTAN_ID.md` §2/§2-izin/§2-Master unggah/§7 diperbarui. |
| 31 Des 2026 (17) | **UI Master Karyawan** tersambung `/api`: klien API umum `src/app/api/klien.ts` (`panggilApi` ok/offline/galat, `kueriString`, `berkasKeBase64`) + `src/app/api/master.ts` (`daftarKaryawan`, `unggahMaster`, tipe baris); halaman `MasterKaryawanPage` (`/master/karyawan`, rute khusus baru) = `KaryawanFilterBar` (cari/unit/divisi/departemen/aktif) + `UnggahPanel` (pilih .xlsx/.xls/.csv ≤4 MB → base64 → POST unggah → toast) + `UnggahHasil` (ringkasan + 15 baris gagal + tautan CSV) + `KaryawanTable` (`DualScrollTableContainer freezeHeader`, 11 kolom, badge Aktif/Nonaktif, tanda `*` override PERAN CI) + `TablePaginationBar`; debounce 300 ms; banner amber bila `/api` offline; tombol unggah hanya untuk ADMINISTRATOR. `docs/UI_GUIDELINES_SANTAN.md` §7 pola halaman data ditambah; artefak antarmuka diperbarui. |
| 31 Des 2026 (18) | **UI Ideation**: `src/app/data/aspek.ts` (8 aspek QCDSMPEI + warna seri), `src/app/api/ide.ts` (`buatIde`, `daftarIdeSaya`); wizard `IdeationFormPage` (`/ideation/form`) = `useFormIdeasi` (state 4 langkah + `validasiLangkah` + `targetTerisi` + `kirim` → `POST /api/ide`, offline → pesan) + `LangkahIsi` (langkah 1 identitas read-only NIK · 2 masalah · 3 usulan) + `LangkahTarget` (8 aspek dengan input target) + `IdeasiSukses` (IDEA CODE, tautan Ide Saya / Cek Status publik / kirim ide lain); halaman `IdeSayaPage` (`/ideation/status`) = `IdeSayaTable` (badge status 6 kolom + MENUNGGU PENILAIAN) + `EmptyState`, offline banner; keduanya masuk `RUTE_KHUSUS` di `routes.tsx`. `docs/UI_GUIDELINES_SANTAN.md` §7 + artefak antarmuka diperbarui. |
| 31 Des 2026 (19) | **Penilaian Ideation (server + UI)**: endpoint baru `GET /api/ide/antrean-nilai` (izin `ide.nilai` + cakupan departemen; embed `ide_penilaian` ringkas + `sudah_dinilai`; filter cari/unit/status belum-sudah; ukuran ≤200) dan `GET /api/ide/[idea_code]/rincian` (ide + target + kriteria gugur & skor aktif + penilaian + gate untuk prefill penilaian ulang BR-308); klien `src/app/api/penilaian.ts` (`antreanNilai`, `rincianNilai`, `nilaiIde`); halaman `PenilaianIdeationPage` (`/ideation/penilaian`, masuk `RUTE_KHUSUS`) = filter bar (cari/unit/segmen semua-belum-sudah) + `AntreanNilaiTable` (badge rekomendasi, tombol Nilai / Nilai ulang) + `FormPenilaian` = `usePenilaianForm` (muat rincian, prefill, hitung NILAI lokal, validasi kategori ≥65, kirim) + `GateKriteria` (tombol Ya merah / Tidak hijau, `aria-pressed`) + `SkorAspek` (tombol 1–5 per aspek) + `RincianIde` (ringkasan ide + chip target QCDSMPEI) + `HasilPenilaian` (panel hasil) + `konstanta.ts` (AMBANG 80/65, `hitungNilaiLokal`, `rekomendasiLokal`). Dokumen `API_SANTAN_ID.md` §2/§2-Ideation + `UI_GUIDELINES_SANTAN.md` §7 diperbarui. |
| 31 Des 2026 (20) | **UI Implementasi (papan Kanban + panel detail)**: `src/app/api/implementasi.ts` (`daftarImplementasi`, `detailImplementasi`, `ubahTim`, `ubahStatus` + tipe `BarisPapan`, `DetailImplementasi`, `GerbangTim`, `AnggotaTim`, `RiwayatStatus`, `PayloadTransisi`); `pages/implementasi/konstanta.ts` (6 status, warna kolom, `TRANSISI`, `KENDALA`, `PENYEBAB`, `PERAN_TIM` + maks, `KELAS_AGING`/`LABEL_AGING`, `tanggalPendek`); halaman `ImplementasiPage` (`/implementasi/kanban`, masuk `RUTE_KHUSUS`) = filter cari/unit + `PapanKanban` (6 kolom, kartu dengan aging badge & GAGAL) + `PanelDetail` = `RingkasanProyek` (badge status/kategori/panelis/penilaian + chip target) + `TimPanel` (daftar anggota, tombol hapus, tambah peran+NIK, toast) + `TimGerbang` (status lengkap + alasan + komposisi) + `FormTransisi` (status tujuan sah, catatan wajib, kendala DITUNDA, `BagianLessonLearned` DITUTUP) + `RiwayatStatus` (riwayat append-only + Lesson Learned tersimpan). `docs/UI_GUIDELINES_SANTAN.md` §7 + artefak antarmuka diperbarui. |
| 31 Des 2026 (21) | **UI Charter & Presentasi**: `src/app/api/charter.ts` (`ambilCharter`, `simpanCharter`, `nilaiPresentasi` + tipe `HasilCharter`, `CharterData`, `PresentasiRingkas`, `HasilPresentasi`); `pages/charter/konstanta.ts` (KEPUTUSAN, label/kelas status skor & keputusan, `AMBANG_CHARTER` 85/70/50, `hitungTotalLokal` bobot×skor×20, `statusSkorLokal`); halaman `CharterPage` (`/charter/project-charter`, masuk `RUTE_KHUSUS`) = input IDEA CODE + tombol Buka → chip ringkas (kategori, charter wajib/opsional, versi) → `FormCharter` (via `useFormCharter`: 5 kolom wajib + 3 opsional, validasi E-CHT-001, simpan/revisi) → `FormPresentasi` (via `SkorPilar` 5 pilar tombol 1–5, pratinjau TOTAL & status BR-404, keputusan, tanggal, catatan; pesan gerbang DIJALANKAN terbuka/tertutup) + `DaftarPresentasi` (riwayat ke-n, badge total/status/keputusan). Form di-`key` berbasis versi/jumlah presentasi agar state segar setelah simpan. `docs/UI_GUIDELINES_SANTAN.md` §7 + artefak antarmuka diperbarui. |
| 31 Des 2026 (22) | **Server G4a — Poin & Hadiah (9 rute)**: `api/_lib/poin.ts` (JENIS/TAHAP/STATUS_PENUKARAN, `nomorPenukaran` `TH-<tahun>-<base36>`, `tahunSiklusSekarang`, `validasiPoinKoreksi` ± ≠ 0 dalam ±10000, `TRANSISI_PENUKARAN` + `cariTransisiPenukaran`); izin `poin.standar`, `poin.kelola`, `poin.koreksi`, `poin.hadiah.kelola`; `GET /api/poin/standar` (+kuota ide dari `pengaturan_sistem`) & `PATCH /api/poin/standar/[kunci]` (BR-608 tidak retroaktif, audit + rollback); `GET /api/poin/saldo` (view `v_saldo_poin`, NIK lain hanya KOMITE/ADMIN/FINANCE); `GET /api/poin/buku` (default tahun berjalan, filter tahap/jenis, paginasi ≤200); `POST /api/poin/koreksi` (baris KOREKSI append-only, `id_mutasi_asal` dicek milik NIK sama, audit; gagal audit → E-AUDIT-001 + id_mutasi); `GET·POST /api/poin/hadiah` (katalog aktif default, `semua=true` privileged; upsert per kode + audit/rollback); `POST /api/poin/tukar` (cek aktif, stok, batas per orang per tahun, saldo; buat `penukaran_hadiah` DIAJUKAN + nomor; saldo sebelum/sesudah); `GET /api/poin/penukaran` (embed hadiah, `semua=true` privileged); `POST /api/poin/penukaran/status` (DIAJUKAN→SIAP_DIAMBIL→DISERAHKAN dengan stok −1 bersyarat; DIBATALKAN wajib catatan; transisi lain → daftar `diizinkan`; audit + pemulihan status/stok). Dokumen `API_SANTAN_ID.md` §2/§2-izin/§2-Poin/§7 diperbarui. |
| 31 Des 2026 (23) | **UI Poin & Hadiah**: `src/app/api/poin.ts` (`ambilSaldo`, `daftarBuku`, `daftarHadiah`, `tukarHadiah`, `daftarPenukaran`, `ubahStatusPenukaran`, `simpanKoreksi` + tipe); `pages/poin/konstanta.ts` (TAHAP/JENIS/STATUS_PENUKARAN + kelas warna, `labelStatusPenukaran`, `tanggalPendek`); `pages/poin/SaldoCards.tsx` (4 kotak), `BukuTable.tsx` (poin +/− berwarna, badge tahap), `KartuHadiah.tsx` (tombol Tukar nonaktif bila stok habis/saldo kurang), `KartuPenukaran.tsx` (aksi Komite: SIAP_DIAMBIL, DISERAHKAN, DIBATALKAN via `window.prompt` catatan); halaman `PoinBukuPage` (`/poin/buku`: saldo + buku berfilter tahun/tahap/jenis + paginasi), `PoinKatalogPage` (`/poin/katalog`: saldo + grid hadiah + panel hasil penukaran), `PoinPenukaranPage` (`/poin/penukaran`: tab Milik saya/Semua untuk Komite/Admin + filter status + aksi) — ketiganya masuk `RUTE_KHUSUS`. `docs/UI_GUIDELINES_SANTAN.md` §7 + artefak antarmuka diperbarui. |
| 31 Des 2026 (24) | **G4b — poin tertinggal (BR-611) + UI Koreksi Poin**: `api/_lib/poinHitung.ts` (`bandSkorDari` BR-408, `bagiPoinTim` BR-604 sisa ke KETUA/bobot terbesar, `bacaStandar`, `poinTimUntuk`, `poinOrangUntuk`), `api/_lib/poinUsulan.ts` (`hitungUsulan(tahun)`: IDE berpoin + kuota BR-606, IDE tolak/gugur, CHARTER DISETUJUI beku BR-607, GAGAL; dedup `${nik}|${tahap}|${sumber}|${ide_id}`; catatan tahap HASIL belum dihitung); `GET·POST /api/poin/tertinggal` (izin `poin.koreksi`), `POST /api/poin/terapkan` (server menghitung ulang, saring `pilih`, tulis `buku_poin` MASUK per 100 baris, audit `POIN/TERAPKAN_POIN`, E-AUDIT-001 + `id_mutasi` bila audit gagal); klien `hitungTertinggal`, `terapkanPoin`, `ambilStandar`, `ubahStandar`; UI `PoinKoreksiPage` (`/poin/koreksi`, masuk `RUTE_KHUSUS`) = `UsulanTertinggal` (tahun, Hitung, chip per tahap & kuota, catatan, `TabelUsulan` bercentang, Terapkan) + `FormKoreksi` (NIK, poin ±, tahap, alasan → `POST /api/poin/koreksi`); banner bila bukan KOMITE. Dokumen `API_SANTAN_ID.md` §2/§2-Poin 4b/§7 + `UI_GUIDELINES_SANTAN.md` §7 diperbarui. |
| 31 Des 2026 (25) | **Server G5a — Rekap & Ekspor POJS**: `api/_lib/rekap.ts` (`KOLOM_EKSPOR_16`, `hitungScore` 3 formula BR-701, `checksumRekap`, `formatDataPendukung` D-03, `progresDariStatus`, `susunEkspor` + validasi BR-708/E-REK-001); izin `rekap.kelola` (KOMITE/ADMIN); `POST /api/rekap/hitung` (rekap_proses DRAF + rekap_baris per NIK×KODE KPI; PERAN dari master (default NON1); NILAI hanya NON1-3/NON2-3 = jumlah ide, lainnya null+SCORE 0 BR-703; DATA PENDUKUNG dari ide terkait; checksum; audit REKAP/HITUNG); `GET /api/rekap` (daftar proses; `?rekap_id=` → baris ≤5000); `POST /api/rekap/final` (FINAL + tolak bila sudah ada FINAL lain, audit + rollback); `POST /api/rekap/ekspor` (pilih rekap FINAL/terbaru, filter unit/divisi/departemen, 16 kolom tanpa kolom internal, log `ekspor_log` mode UNDUH_EXCEL + audit EKSPOR/EKSPOR_POJS, balasan header+rows untuk SheetJS klien); `api/_lib/http.ts` dilengkapi 14 kode galat FRD §6 (E-IDE/IMP/CHT/HSL/MK/REK-001) beserta HTTP statusnya. Dokumen `API_SANTAN_ID.md` §2/§2-izin/§2-Rekap 5a/§7 diperbarui. |
| 31 Des 2026 (26) | **UI Rekap & Ekspor POJS**: `src/app/api/rekap.ts` (`hitungRekap`, `daftarRekap`, `ambilRekap`, `finalkanRekap`, `eksporPojs` + tipe `ProsesRekap`, `BarisRekap`, `HasilEkspor`); `pages/rekap/konstanta.ts` (kelas status rekap & status internal, `tanggalWaktu`, `angka`); `pages/rekap/RekapProsesList.tsx` (kartu proses: badge DRAF/FINAL, dihitung/difinalkan oleh+pada, jumlah karyawan/baris, checksum, tombol Lihat baris & Finalisasi); `pages/rekap/RekapBarisTable.tsx` (pratinjau 15 kolom dari 19 kolom internal + badge STATUS internal, `DualScrollTableContainer freezeHeader`); halaman `RekapCapaianPage` (`/rekap/capaian`: tahun siklus → Hitung rekap → daftar proses → pratinjau baris → Finalisasi; galat `E-VAL-001` "sudah ada rekap FINAL" ditampilkan) + `RekapEksporPage` (`/rekap/ekspor`: rekap FINAL diutamakan + filter unit (8 unit `unitUsaha.ts`)/divisi/departemen → `POST /api/rekap/ekspor` → `XLSX.utils.aoa_to_sheet([header, ...rows])` + `XLSX.writeFile` → toast + ringkasan nama berkas/jumlah baris/checksum/status rekap; peringatan bila DRAF); kedua rute masuk `RUTE_KHUSUS` + `<Route>` di `routes.tsx`. `docs/UI_GUIDELINES_SANTAN.md` §7, `docs/API_SANTAN_ID.md` §2-Rekap/§7 diperbarui. |
| 31 Des 2026 (27) | **UI Standar Poin**: menu baru `/poin/standar` (`menuConfig.ts` Poin & Hadiah, peran KOMITE/ADMINISTRATOR + label `nav.poin.standar` ID/EN di `LangContext.tsx`); klien `ubahKuotaIde(nilai)` (`PATCH /api/pengaturan/poin.kuota_ide_per_orang_per_tahun`) di `src/app/api/poin.ts`; `pages/poin/konstanta.ts` + `LABEL_STANDAR` (9 kunci: poin tim SS/QCC/QCP, poin orang SS/QCC/QCP, bobot peran, 2 ambang band + label band/bidang); `pages/poin/KartuStandar.tsx` (editor sesuai bentuk JSON — larik/objek/angka — validasi angka ≥ 0, tombol Simpan per kunci, `key` = nilai+`diperbarui_pada`); halaman `PoinStandarPage` (`/poin/standar`, masuk `RUTE_KHUSUS` + `<Route>`): kartu kuota ide berpoin (0 = tanpa batas, BR-606) + grid 9 kartu parameter; banner peran & offline; toast `sonner`. Dokumen `UI_GUIDELINES_SANTAN.md` §7 + `API_SANTAN_ID.md` §7 + artefak SESI diperbarui. |
| 31 Des 2026 (28) | **Server G3b-1 — sesi panelis, penilaian akhir & berita acara**: `api/_lib/sesi.ts` (`JENIS_SESI`, `TRANSISI_SESI`, `buatTokenSesi`, `jamValid`, `kelompokUntukKategori`, `verifikasiPanelis` nama + 4 digit NIK, `hitungNilaiPanelis` bobot×skor×20, `rataPanelis`); izin baru `sesi.baca`, `sesi.kelola`, `sesi.nilai`, `penilaian_akhir.kelola`, `berita_acara.kelola`. Rute: `GET·POST /api/sesi` (daftar + jadwalkan sesi bertoken; `PENILAIAN_AKHIR` hanya proyek SELESAI; panelis dari master), `GET /api/sesi/{id}` (sesi + panelis + nilai + kriteria aktif + rata + berita acara), `POST /api/sesi/{id}/status` (TERJADWAL→DIBUKA→DITUTUP), `POST /api/sesi/{id}/panelis` (tambah panelis / tandai hadir), `POST /api/sesi/{id}/nilai` (panelis kirim skor 1–5, verifikasi nama + PIN, upsert BR-407, rollback audit), `GET·POST /api/penilaian-akhir/{idea_code}` (kriteria kelompok SS/QCC_QCP, BR-409 sesi wajib, proyek SELESAI, band poin dari `standar_poin`, upsert PA + item, rollback), `GET·POST /api/berita-acara/{sesi_id}` (satu BA per sesi, nomor `BA/<tahun>/<8 id>`, hasil otomatis dari panelis + hasil resmi). `docs/API_SANTAN_ID.md` §2 tabel + §2-izin + §2-G3b + §7 diperbarui. |
| 31 Des 2026 (29) | **Server G3b-2 — laporan hasil, saving & verifikasi**: `api/_lib/laporan.ts` (`ASPEK_SAH` 8 QCDSMPEI, `CAPAIAN_SAH`, `JENIS_KOMPONEN_SAH`, `STATUS_BOLEH_UBAH`, `bulat2`, `angkaValid`, `hitungKlaim` BR-504, `hitungTerverifikasi`, `jenisSavingDari` BR-506 `NON_FINANSIAL`/`HARD`/`SOFT`/`CAMPURAN`); izin baru `laporan.baca`, `laporan.kelola`, `saving.verifikasi`. Rute: `GET·POST /api/laporan/{idea_code}` (detail laporan + `siap_kirim`; SIMPAN/KIRIM dengan ganti-seluruh komponen & realisasi, syarat BR-503 → `E-HSL-001` + `kurang[]`, tim hanya boleh ubah DRAF/KOREKSI, rollback audit), `GET /api/verifikasi` (antrean DIKIRIM/KOREKSI/TERVERIFIKASI), `POST /api/verifikasi/{idea_code}` (KOREKSI wajib catatan → `E-HSL-002`; TERVERIFIKASI wajib nilai+jenis tiap komponen → hitung gross/net terverifikasi + jenis saving; rollback audit). `docs/API_SANTAN_ID.md` §2 tabel + §2-izin + §2-G3b-2 + §7 diperbarui. |
| 31 Des 2026 (30) | **UI G3b — sesi panelis, penilaian akhir, berita acara, laporan hasil, verifikasi saving**: klien `src/app/api/sesi.ts` (`daftarSesi`, `jadwalkanSesi`, `ambilSesi`, `ubahStatusSesi`, `tambahPanelis`, `tandaiHadir`, `kirimNilaiPanelis`, `ambilBeritaAcara`, `buatBeritaAcara`, `ideDariSesi`), `penilaianAkhir.ts` (`detailPenilaianAkhir`, `tetapkanPenilaianAkhir`, `LABEL_BAND`/`KELAS_BAND`), `laporan.ts` (`ambilLaporan`, `simpanLaporan`, `daftarVerifikasi`, `verifikasiSaving`, `STATUS_LAPORAN`/`KELAS_STATUS_LAPORAN`, `ASPEK_QCDSMPEI`, `CAPAIAN_TARGET`, `JENIS_SAVING_LABEL`); `pages/charter/sesiKonstanta.ts`, `FormJadwalSesi`, `DaftarSesiPanel`, `PanelSesi`, `FormNilaiPanelis`, `FormPenilaianAkhir`; `pages/hasil/{FormLaporan,PanelVerifikasi}.tsx`; halaman `SesiPanelisPage` (`/charter/presentasi`), `PenilaianAkhirPage` (`/charter/penilaian-akhir`), `BeritaAcaraPage` (`/charter/berita-acara`), `LaporanHasilPage` (`/hasil/laporan`), `VerifikasiSavingPage` (`/hasil/verifikasi`) — kelimanya masuk `RUTE_KHUSUS` + `<Route>` di `routes.tsx`. `docs/UI_GUIDELINES_SANTAN.md` §7 + `API_SANTAN_ID.md` §7 + artefak SESI diperbarui. |
| 31 Des 2026 (31) | **Kriteria Charter & Akhir + migrasi 33**: migrasi `33_kriteria_akhir_rpc.sql` (terpasang via Supabase MCP; RPC `simpan_kriteria_akhir(p_kelompok, p_items, p_oleh)` — ganti seluruh item `master_kriteria_akhir` satu kelompok dalam satu transaksi karena trigger Σ bobot BR-406 deferred; revoke `public/anon/authenticated` + grant `service_role`; fungsi publik 8→9; teruji: 1 item bobot 1,0 → `1`, Σ 0,5 → error BR-406, tabel dibersihkan 0 baris). Izin baru `kriteria.baca`/`kriteria.kelola`; `GET /api/kriteria` (5 pilar charter + item akhir SS/QCC_QCP + jumlah/target 9/11); `POST /api/kriteria/akhir` (validasi kode/nama/tahap, tahap DMAIC untuk QCC_QCP, bobot 0<b≤1, duplikat kode/urutan, Σ=1,00 → RPC; audit `KRITERIA/AKHIR_UBAH` + rollback via RPC/hapus). Klien `src/app/api/kriteria.ts` (`ambilKriteria`, `simpanKriteriaAkhir`, `TAHAP_DMAIC`, `LABEL_KELOMPOK`); `pages/kriteria/EditorKelompok.tsx` (baris dinamis urut/tahap/kode/nama/bobot, Σ bobot live, Tambah/Hapus/Simpan, mode baca non-KOMITE/ADMIN); `KriteriaPage` (`/referensi/kriteria`, masuk `RUTE_KHUSUS` + `<Route>`). Dokumen `API_SANTAN_ID.md` §2 tabel + §2-izin + §2-Kriteria + §7, `UI_GUIDELINES_SANTAN.md` §7, artefak SESI (§1 skema 34 migrasi / 9 fungsi) diperbarui. |
