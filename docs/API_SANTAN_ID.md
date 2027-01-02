# Server `/api` SANTAN — Implementasi & Kontrak (Fase Demo)

Rujukan: `FRD_SANTAN_ID.md` §3.1 (FR-AUTH), §3.2 (FR-RBAC), §3.3 (FR-AUDIT), §5 (kontrak), §6 (kode galat).

> **Format URL saat ini (gabungan, maks. 11 Serverless Function):** semua endpoint di dokumen ini
> sekarang dipanggil sebagai `/api/<grup>?action=<aksi>&<param>=…` — contoh `POST /api/ide/{idea_code}/nilai`
> menjadi `POST /api/ide?action=nilai&idea_code=…`. Daftar grup & action lengkap ada di komentar kepala
> setiap `api/<grup>.ts`; aturan penambahan endpoint ada di `AGENTS.md` → *Backend & Data Rules*.
> Action baru: `POST /api/ide?action=lampiran-unggah` (signed upload URL lampiran ke `santan-lampiran`) dan
> `GET /api/dashboard?action=notifikasi` (`{ belum_dibaca, baris }` untuk pengguna sesi).

## 1. Arsitektur

- **Vercel Serverless Functions** di folder `api/` (runtime Node; `_lib/*` dan `_handlers/*` bukan rute karena berawalan `_`). Maksimal 11 fungsi — saat ini 10 router `api/<grup>.ts`.
- Semua akses database melalui **`service_role`** (`api/_lib/supabase.ts`). RLS 49/49 default-deny + tidak ada hak `anon`, sehingga data hanya bisa dibaca/ditulis server (BR-106, FR-RBAC-003).
- Sesi = cookie **`santan_sesi`** (`HttpOnly; Secure; SameSite=Lax; Path=/`, 8 jam). Nilai cookie = token acak 32 byte (base64url); database hanya menyimpan `sha256(token)` di `sesi_pengguna.token_hash` (BR-809, D-08).
- `vercel.json` me-rewrite semua path selain `/api/*` ke `/index.html` (SPA React Router), sehingga `/api` tidak pernah tertimpa.

### Variabel lingkungan (`.env.example`)

| Nama | Isi |
|---|---|
| `SUPABASE_URL` | `https://vwccjyjsrbtdvfnnxurn.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key dari Dashboard Supabase — **tanpa awalan `VITE_`/`NEXT_PUBLIC_`** |
| `NODE_ENV` | diisi Vercel (`production`) → atribut `Secure` pada cookie aktif |

Lokal: `vercel dev` (membaca `.env.local`). Deploy: Project Settings → Environment Variables.

## 2. Endpoint terpasang (`api/**`)

| Method | Path | FR | Berkas |
|---|---|---|---|
| `POST` | `/api/auth/login` | FR-AUTH-001 | `api/auth/login.ts` |
| `POST` | `/api/auth/logout` | FR-AUTH-003 | `api/auth/logout.ts` |
| `GET` | `/api/auth/sesi` | FR-AUTH-002, FR-RBAC-002 | `api/auth/sesi.ts` |
| `GET` | `/api/audit` | FR-AUDIT-003 | `api/audit/index.ts` |
| `GET` | `/api/master/karyawan` | FR-MK-007 | `api/master/karyawan/index.ts` |
| `POST` | `/api/master/karyawan/unggah` | FR-MK-001…004 (PR-201) | `api/master/karyawan/unggah/index.ts` |
| `GET` | `/api/master/karyawan/unggah/{id}/gagal` | FR-MK-003 | `api/master/karyawan/unggah/[id]/gagal.ts` |
| `GET` | `/api/master/kpi` | PR-202 | `api/master/kpi/index.ts` |
| `PATCH` | `/api/master/kpi/{kode}` | PR-202 | `api/master/kpi/[kode].ts` |
| `GET` | `/api/pengaturan` | PR-105 | `api/pengaturan/index.ts` |
| `PATCH` | `/api/pengaturan/{kunci}` | PR-105 | `api/pengaturan/[kunci].ts` |
| `GET`·`POST`·`PATCH` | `/api/akses/peran` | FR-RBAC-005 | `api/akses/peran.ts` |
| `GET`·`POST` | `/api/ide` | FR-IDE-001, FR-IDE-002 (PR-301) | `api/ide/index.ts` |
| `POST` | `/api/ide/{idea_code}/nilai` | FR-IDE-005 (PR-303) | `api/ide/[idea_code]/nilai.ts` |
| `GET` | `/api/ide/status` (publik) | FR-IDE-004 | `api/ide/status.ts` |
| `GET` | `/api/ide/antrean-nilai` | PR-303 (antrean penilai) | `api/ide/antrean-nilai.ts` |
| `GET` | `/api/ide/{idea_code}/rincian` | PR-303 (rincian penilaian) | `api/ide/[idea_code]/rincian.ts` |
| `GET` | `/api/implementasi` | FR-IMP-001, FR-IMP-005 | `api/implementasi/index.ts` |
| `GET` | `/api/implementasi/{idea_code}` | FR-IMP-001 | `api/implementasi/[idea_code]/index.ts` |
| `POST` | `/api/implementasi/{idea_code}/tim` | FR-IMP-004 | `api/implementasi/[idea_code]/tim.ts` |
| `POST` | `/api/implementasi/{idea_code}/status` | FR-IMP-002, FR-IMP-003 | `api/implementasi/[idea_code]/status.ts` |
| `GET`·`POST` | `/api/charter/{idea_code}` | FR-CHT-001 (PR-501) | `api/charter/[idea_code]/index.ts` |
| `POST` | `/api/charter/{idea_code}/presentasi` | FR-CHT-002, FR-CHT-003 (PR-502) | `api/charter/[idea_code]/presentasi.ts` |
| `GET` | `/api/poin/standar` | FR-POIN-001 (PR-701) | `api/poin/standar/index.ts` |
| `PATCH` | `/api/poin/standar/{kunci}` | FR-POIN-006 (PR-701) | `api/poin/standar/[kunci].ts` |
| `GET` | `/api/poin/saldo` | FR-POIN-007 (PR-703) | `api/poin/saldo.ts` |
| `GET` | `/api/poin/buku` | FR-POIN-002 (PR-702) | `api/poin/buku.ts` |
| `POST` | `/api/poin/koreksi` | FR-POIN-008 (BR-601) | `api/poin/koreksi.ts` |
| `GET`·`POST` | `/api/poin/hadiah` | FR-POIN-007 (PR-704) | `api/poin/hadiah.ts` |
| `POST` | `/api/poin/tukar` | FR-POIN-007 (PR-705) | `api/poin/tukar.ts` |
| `GET` | `/api/poin/penukaran` | FR-POIN-007 | `api/poin/penukaran/index.ts` |
| `POST` | `/api/poin/penukaran/status` | FR-POIN-007 (BR-609) | `api/poin/penukaran/status.ts` |
| `GET`·`POST` | `/api/poin/tertinggal` | FR-POIN-008 (BR-611) | `api/poin/tertinggal.ts` |
| `POST` | `/api/poin/terapkan` | FR-POIN-008 (BR-611) | `api/poin/terapkan.ts` |
| `GET` | `/api/rekap` | FR-REK-003 (PR-801) | `api/rekap/index.ts` |
| `POST` | `/api/rekap/hitung` | FR-REK-003 (PR-801) | `api/rekap/hitung.ts` |
| `POST` | `/api/rekap/final` | BR-712 | `api/rekap/final.ts` |
| `POST` | `/api/rekap/ekspor` | FR-REK-004 (PR-802) | `api/rekap/ekspor.ts` |
| `GET`·`POST` | `/api/rekap/kirim` | FR-REK-007 (PR-803, Go-Live) | `api/rekap/kirim/index.ts` |
| `POST` | `/api/rekap/kirim/status` | BR-713 | `api/rekap/kirim/status.ts` |
| `GET` | `/api/dashboard` | FR-108, FR-801 | `api/dashboard/index.ts` |
| `GET`·`POST` | `/api/sesi` | FR-AKH-002 (PR-503) | `api/sesi/index.ts` |
| `GET` | `/api/sesi/{id}` | FR-AKH-002 | `api/sesi/[id].ts` |
| `POST` | `/api/sesi/{id}/status` | FR-AKH-002 (BR-407) | `api/sesi/[id]/status.ts` |
| `POST` | `/api/sesi/{id}/panelis` | FR-AKH-002 (BR-407, BR-410) | `api/sesi/[id]/panelis.ts` |
| `POST` | `/api/sesi/{id}/nilai` | FR-AKH-002 (BR-407) | `api/sesi/[id]/nilai.ts` |
| `GET`·`POST` | `/api/penilaian-akhir/{idea_code}` | FR-AKH-001, FR-AKH-003 (PR-504/505) | `api/penilaian-akhir/[idea_code].ts` |
| `GET`·`POST` | `/api/berita-acara/{sesi_id}` | FR-AKH-004 (BR-410) | `api/berita-acara/[sesi_id].ts` |
| `GET`·`POST` | `/api/laporan/{idea_code}` | FR-HSL-001, FR-HSL-002 (PR-601) | `api/laporan/[idea_code].ts` |
| `GET` | `/api/verifikasi` | FR-HSL-003 (PR-602) | `api/verifikasi/index.ts` |
| `POST` | `/api/verifikasi/{idea_code}` | FR-HSL-003, FR-HSL-004 (PR-602) | `api/verifikasi/[idea_code].ts` |
| `GET` | `/api/kriteria` | FR-SET-004, FR-AKH-001 (PR-105, PR-504) | `api/kriteria/index.ts` |
| `POST` | `/api/kriteria/akhir` | FR-SET-004 (BR-406) | `api/kriteria/akhir.ts` |

### Alur `POST /api/auth/login` (FR-AUTH-001)
1. `master_karyawan` dicari dari `id_karyawan` → tidak ada: `E-AUTH-001`.
2. `aktif = false` → `E-AUTH-002` (sebab `karyawan_nonaktif`).
3. `pengguna_aplikasi.aktif = false` → `E-AUTH-002` (sebab `akun_nonaktif`).
4. PIN: bila `pengguna_aplikasi.pin_hash` terisi → bandingkan `sha256(pin)`; bila kosong → bandingkan **4 karakter terakhir `id_karyawan`** (D-08). Salah → `E-AUTH-003`.
5. Token acak 32 byte; `sesi_pengguna.token_hash = sha256(token)`, `kedaluwarsa_pada = now() + 8 jam`, isi `ip` + `user_agent`.
6. Cookie `santan_sesi` diset (HttpOnly, Secure saat produksi, SameSite=Lax).
7. `pengguna_aplikasi` dibuat otomatis (`aktif = true`) bila belum ada (FR-AUTH-005).
8. Audit `AUTH/MASUK`; setiap kegagalan dicatat `AUTH/GAGAL_MASUK` + alasan.

### Validasi sesi (FR-AUTH-002/004)
`wajibSesi()`: cookie → `sha256` → `sesi_pengguna` dengan `dicabut_pada is null` dan `kedaluwarsa_pada > now()`. Valid → perpanjangan geser s.d. maksimum **12 jam sejak `dibuat_pada`** (cookie diperbarui). Lalu memuat `master_karyawan` (aktif?) + `pengguna_peran` aktif → **peran + cakupan** (`semua_departemen`, gabungan `cakupan_divisi[]`/`cakupan_departemen[]`; Komite & Administrator otomatis semua departemen).

### Matriks izin server (`api/_lib/auth.ts → IZIN`)

| Aksi | Peran diizinkan |
|---|---|
| `audit.baca`, `audit.ekspor` | KOMITE, ADMINISTRATOR |
| `master_karyawan.baca`, `master_karyawan.ubah` | ADMINISTRATOR |
| `master_karyawan.unggah` | ADMINISTRATOR |
| `master_kpi.baca` | KOMITE, ADMINISTRATOR, CI_ADVOCATE |
| `master_kpi.ubah` | KOMITE, ADMINISTRATOR |
| `pengaturan.baca`, `pengaturan.ubah` | KOMITE, ADMINISTRATOR |
| `akses.kelola` | ADMINISTRATOR |
| `ide.nilai` | PIC_DEPARTEMEN, CI_ADVOCATE, KOMITE (+ cek cakupan departemen ide) |
| `implementasi.baca` | PIC_DEPARTEMEN, CI_ADVOCATE, KOMITE, ADMINISTRATOR (+ cakupan) |
| `implementasi.kelola` | PIC_DEPARTEMEN, CI_ADVOCATE, KOMITE (+ cakupan) |
| `charter.baca` | PIC_DEPARTEMEN, CI_ADVOCATE, KOMITE, PANELIS, ADMINISTRATOR (+ cakupan) |
| `charter.kelola` | CI_ADVOCATE, KOMITE (+ cakupan) |
| `presentasi.nilai` | PANELIS, KOMITE |
| `sesi.baca` | PIC_DEPARTEMEN, CI_ADVOCATE, PANELIS, KOMITE, ADMINISTRATOR |
| `sesi.kelola` | KOMITE, ADMINISTRATOR |
| `sesi.nilai` | PANELIS, KOMITE (+ verifikasi nama & 4 digit terakhir NIK panelis) |
| `penilaian_akhir.kelola` | KOMITE |
| `kriteria.baca` | KOMITE, ADMINISTRATOR, CI_ADVOCATE, PANELIS |
| `kriteria.kelola` | KOMITE, ADMINISTRATOR |
| `berita_acara.kelola` | KOMITE, ADMINISTRATOR |
| `laporan.baca` | PIC_DEPARTEMEN, CI_ADVOCATE, KOMITE, FINANCE, ADMINISTRATOR |
| `laporan.kelola` | PIC_DEPARTEMEN, CI_ADVOCATE, KOMITE |
| `saving.verifikasi` | KOMITE, FINANCE |
| `poin.standar` | KOMITE, ADMINISTRATOR |
| `poin.kelola` | KOMITE, ADMINISTRATOR |
| `poin.koreksi` | KOMITE |
| `poin.hadiah.kelola` | KOMITE, ADMINISTRATOR |
| `rekap.kelola` | KOMITE, ADMINISTRATOR |
| `dashboard.baca` | semua peran (KARYAWAN, PIC_DEPARTEMEN, CI_ADVOCATE, PANELIS, KOMITE, FINANCE, ADMINISTRATOR) |

Aksi yang tidak terdaftar **selalu ditolak** (default deny, BR-106).

### Ideation (gelombang 2a)

- `POST /api/ide` — body `{ judul, scope_area?, deskripsi_kondisi, dampak_masalah, penyebab_akar_masalah, usulan_perbaikan, perkiraan_biaya?, target:[{aspek,target}], dokumentasi?:[{path_storage,nama_berkas,ukuran_byte,tipe_mime}] }`. NIK = pengguna sesi; nama/unit/divisi/departemen dari `master_karyawan` (BR-206). Target ≥ 1 aspek QCDSMPEI; dokumentasi ≤ 5 MB & tipe terbatas → `E-IDE-002`. IDEA CODE via `buat_idea_code(tahun, kode_dept)` (`master_departemen.kode_dept`, cadangan 3 huruf awal departemen). Balasan 201 `{ idea_code, ide_id, tahun_siklus, kode_dept }`.
- `GET /api/ide` — daftar ide milik pengguna sesi (maks 100).
- `POST /api/ide/{idea_code}/nilai` — body `{ gate:[{kriteria_kode,jawaban,catatan?}], skor?:{problem_definition,impact_scope,roi,catatan_*}, kategori_project? }`. Semua kriteria aktif `master_kriteria_gugur` wajib dijawab; satu `jawaban: true` → `GUGUR` + `TIDAK_DIREKOMENDASIKAN` (BR-304). Lolos → skor 1–5 tiap aspek → `NILAI = round((0,30·s1+0,30·s2+0,40·s3)/5×100, 1)` (BR-305); ambang dari `pengaturan_sistem` (80/65/65, BR-306); `kategori_project` wajib bila NILAI ≥ 65 (BR-307); NILAI ≥ ambang antrean & status masih kosong → status `ANTRIAN` + baris `ide_riwayat_status` (BR-309). Penilaian ulang menimpa baris yang sama (BR-308).
- `GET /api/ide/status?kode=…` atau `?nik=…` — publik, tanpa data pribadi (BR-302/BR-104): `tahap` (`DIAJUKAN`/`DINILAI`/`GUGUR`/status tindak lanjut), `rekomendasi`, `nilai`, `kategori_project`, tanggal. Rate limit 30/menit/IP (in-memory per instance — produksi disarankan Vercel KV/Upstash).
- `GET /api/ide/antrean-nilai?cari=&unit=&status=belum|sudah&ukuran=` (maks 1000) — antrean ide untuk penilai (izin `ide.nilai`, cakupan departemen): baris ide (`nik`, `nama_pengusul`, `dikirim_pada`, kategori) + atribut master karyawan (`unit_usaha_karyawan`, `divisi_karyawan`, `departemen_karyawan`, `jabatan`, `role`, `peran_ci`) + `ide_penilaian` ringkas (nilai, rekomendasi, hasil tahap 1, tanggal, reviewer) + `sudah_dinilai`. Dipakai layar Penilaian Ideation.
- `GET /api/ide/{idea_code}/rincian` — rincian ide untuk layar penilaian: ide + `target` + `kriteria_gugur` aktif + `kriteria_skor` aktif (dengan bobot) + `penilaian` & `gate` yang sudah ada (untuk prefill penilaian ulang, BR-308). Izin `ide.nilai` + cakupan departemen.

### Implementasi (gelombang 2b)

- `GET /api/implementasi?status=&cari=&unit=&ukuran=` — papan Kanban (FR-IMP-001): ide berstatus tidak-null, cakupan departemen diterapkan; tiap baris membawa `umur_antrean_hari` + `aging` (`normal` ≤ 91 hari, `perlu_dibahas` > 91, `wajib_diputuskan` > 183 — BR-317); `ringkasan.per_status` untuk 6 kolom.
- `GET /api/implementasi/{idea_code}` — detail proyek: ide + `target` + `tim` + `gerbang_tim` + `persetujuan_panelis` (`perlu`, `keputusan_terakhir`, `disetujui`) + `riwayat` status + `penilaian` + `charter` + `presentasi` terakhir + `lessons_learned`.
- `POST /api/implementasi/{idea_code}/tim` — body `{ aksi: 'TAMBAH'|'HAPUS', peran_tim, nik }` (peran: CI_SPONSOR · CI_ADVOCATE · KETUA · ANGGOTA · AHLI_PENDUKUNG). Batas: sponsor 1 · advocate ≤ 1 · ketua 1 · anggota ≤ 20 · ahli ≤ 10; ukuran inti KETUA+ANGGOTA SS 1–3 · QCC 3–8 · QCP 3–10 → `E-IMP-003`. Nama & departemen dari `master_karyawan`. Audit `IMPLEMENTASI/UBAH_TIM`; gagal audit ⇒ insert/delete dibatalkan.
- `POST /api/implementasi/{idea_code}/status` — body `{ ke, catatan, kendala?, lesson_learned?: { penyebab, uraian_kejadian, pelajaran, rekomendasi, link_dokumen? } }`. State machine (FR-IMP-002): `ANTRIAN → PERSIAPAN_PERSETUJUAN` (tim ada **atau** charter ada untuk QCC/QCP), `… → DIJALANKAN` (gerbang tim lengkap → `E-IMP-004`; QCC/QCP wajib keputusan presentasi terakhir `DISETUJUI` → `E-IMP-005`), `DIJALANKAN → SELESAI`, `→ DITUNDA` (wajib `kendala`), `→ DITUTUP` (wajib `catatan` + Lesson Learned lengkap → `E-IMP-002`; ide yang pernah `DIJALANKAN` ditandai `gagal = true`, BR-319); transisi lain → `E-IMP-001`. `catatan` wajib (BR-318). Efek: `status`, `antrean_sejak` saat kembali ke ANTRIAN, `tgl_mulai`/`tgl_selesai`, `gagal`; menulis `ide_riwayat_status` (append-only) + audit `IMPLEMENTASI/UBAH_STATUS` (jika gagal audit ⇒ status dipulihkan).

### Charter & presentasi (gelombang 3a)

- `GET /api/charter/{idea_code}` — `charter` (atau null) + `kriteria` 5 pilar (`master_kriteria_charter` aktif: KETAJAMAN_JUDUL 0.20 · FORMULASI_TARGET_SMART 0.20 · KELAYAKAN_KOMPOSISI_TIM 0.15 · RENCANA_KERJA_TIME_SCHEDULE 0.20 · POTENSI_BENEFIT_PREDIKSI_RISIKO 0.25) + `presentasi` (semua ke-n, terbaru dulu) + `charter_wajib` (true untuk QCC/QCP, BR-401).
- `POST /api/charter/{idea_code}` — body `{ business_case, peluang_masalah, goal_statement, project_scope, target_selesai, target_mulai?, milestone?, link_presentasi? }` (tanggal `YYYY-MM-DD`). Kolom wajib kosong / tanggal salah → `E-CHT-001`; `target_mulai > target_selesai` → `E-VAL-001`. Buat → `versi = 1`; perbarui → `versi + 1` (revisi). Audit `CHARTER/BUAT|UBAH` (gagal ⇒ perubahan dibatalkan).
- `POST /api/charter/{idea_code}/presentasi` — body `{ presentasi_ke?, tanggal_presentasi?, skor: [{ kriteria_kode, skor }], keputusan, catatan? }`. Seluruh pilar aktif wajib diskor 1–5 (`E-VAL-001` + daftar `belum_diskor`/`skor_tidak_sah`); `nilai_pilar = bobot × skor × 20`, `total_skor = Σ` (BR-403); `status_skor` dari ambang `pengaturan_sistem` (85 / 70 / 50 → `APPROVED_HIGH_POTENTIAL` / `APPROVED_STANDARD` / `REVISED` / `REJECTED_DROP`, BR-404); `keputusan` ∈ DIJADWALKAN · DISETUJUI · REVISI · DITOLAK. `presentasi_ke` kosong → otomatis `maks + 1` (maks 20). Upsert per (ide, ke-n) (BR-405). Balasan menyertakan `rincian` pilar + `gerbang_dijalankan` (`diperlukan`, `terbuka` = QCC/QCP **dan** keputusan `DISETUJUI`) — inilah yang dibaca endpoint `POST /api/implementasi/{idea_code}/status` untuk `E-IMP-005`. Audit `CHARTER/PRESENTASI` (gagal ⇒ data dipulihkan).
- Catatan: keputusan presentasi di endpoint ini diisi oleh peran `PANELIS` atau `KOMITE` (asumsi tata kelola; FRD tidak mengunci aktor per-field). `nilai_panelis` per panelis (G3) belum dipakai — endpoint ini menyimpan agregat `charter_presentasi`.

### Sesi panelis, penilaian akhir & berita acara (gelombang 3b) `api/_lib/sesi.ts`

- `GET /api/sesi?ide=<IDEA CODE>&jenis=&status=` — daftar sesi (maks 100, terbaru dulu) + `ide(idea_code, judul, kategori_project, status)` + `sesi_panelis(count)`; izin `sesi.baca`.
- `POST /api/sesi` — body `{ idea_code, jenis, tanggal, jam?, lokasi?, panelis?: [{ nik }] }`. `jenis` ∈ `PRESENTASI_CHARTER` · `PENILAIAN_AKHIR`; sesi `PENILAIAN_AKHIR` hanya untuk proyek `SELESAI` (FR-AKH-001); NIK panelis harus ada & aktif di `master_karyawan`; **token sesi** acak 18 byte base64url dibuat server. Balasan 201 `{ id, token, status: 'TERJADWAL', panelis, jumlah_panelis }`. Audit `SESI/JADWALKAN` (gagal ⇒ sesi + panelis dihapus). Izin `sesi.kelola`.
- `GET /api/sesi/{id}` — `sesi` (dengan `ide`) + `panelis` + `nilai` + `kriteria` aktif (5 pilar charter atau item `master_kriteria_akhir` kelompok `SS`/`QCC_QCP` sesuai `kategori_project`) + `rata` per kriteria + `berita_acara`. Izin `sesi.baca`.
- `POST /api/sesi/{id}/status` — body `{ ke: 'DIBUKA' | 'DITUTUP' }`; hanya `TERJADWAL→DIBUKA→DITUTUP`, transisi lain ditolak dengan daftar `diizinkan`; mengisi `dibuka_pada`/`ditutup_pada`. Audit `SESI/BUKA|TUTUP` (gagal ⇒ status & waktu dipulihkan). Izin `sesi.kelola`.
- `POST /api/sesi/{id}/panelis` — `{ nik }` tambah panelis (ditolak bila sesi `DITUTUP`, NIK nonaktif, atau duplikat) **atau** `{ sesi_panelis_id, hadir }` tandai kehadiran (BR-410). Audit `SESI/TAMBAH_PANELIS|KEHADIRAN`. Izin `sesi.kelola`.
- `POST /api/sesi/{id}/nilai` — body `{ nik, pin (4 digit terakhir NIK), nama?, skor: [{ kriteria_kode, skor 1–5 }] }`. Sesi harus `DIBUKA`; panelis harus terdaftar pada sesi; `verifikasiPanelis` mencocokkan 4 digit terakhir NIK (`E-AUTH-003`) dan nama bila dikirim. Seluruh kriteria aktif wajib diskor (`E-VAL-001` + `belum_diskor`/`skor_tidak_sah`); `nilai = bobot × skor × 20` (`hitungNilaiPanelis`). Pengiriman ulang **mengganti** baris yang sama (upsert `sesi_id, sesi_panelis_id, kriteria_kode`, BR-407) + menandai `hadir = true`. Audit `SESI/NILAI_PANELIS` (gagal ⇒ skor sebelumnya dipulihkan). Izin `sesi.nilai`.
- `GET /api/penilaian-akhir/{idea_code}` — `ide`, `kelompok`, `kriteria` aktif, `penilaian` (PA + `items`) atau null, `sesi` penilaian akhir, `rata_panelis` per kriteria (gabungan sesi ide). `kriteria_kosong = true` bila `master_kriteria_akhir` belum diisi. Izin `charter.baca`.
- `POST /api/penilaian-akhir/{idea_code}` — body `{ sesi_id?, items?: [{ kriteria_kode, nilai_item 0–100 }], nilai_akhir?, catatan? }`. Semua kriteria aktif wajib dinilai bila `items` dikirim; `nilai_akhir` default = Σ item; semua item 0–100. **BR-409**: nilai akhir pertama hanya bila sesi `PENILAIAN_AKHIR` sudah dijadwalkan (bila `sesi_id` kosong dipakai sesi terbaru; `sesi_id` eksplisit harus milik ide & berjenis `PENILAIAN_AKHIR`); proyek wajib `SELESAI` (FR-AKH-001) kecuali nilai akhir sudah ada sebelumnya. Band poin dari `standar_poin` (`band_skor.ambang_tengah`/`ambang_tinggi`, default 70 / 84,9 → `DASAR`/`TENGAH`/`TERTINGGI`, BR-408). Upsert `penilaian_akhir` per ide + ganti `penilaian_akhir_item`. Audit `PENILAIAN_AKHIR/TETAPKAN` (gagal ⇒ PA + item sebelumnya dipulihkan). Izin `penilaian_akhir.kelola` (KOMITE).
- `GET /api/berita-acara/{sesi_id}` — `sesi` (dengan `ide`) + `panelis` + `nilai` + `rata` + `berita_acara` (bila ada). Izin `charter.baca`.
- `POST /api/berita-acara/{sesi_id}` — body `{ hasil? }`. Satu berita acara per sesi (duplikat → `E-VAL-001`); `hasil` kosong disusun server: jenis sesi, ide, tanggal, jumlah panelis & hadir, rata-rata skor panelis, plus hasil resmi (presentasi charter terakhir atau `penilaian_akhir`). Nomor `BA/<tahun>/<8 id sesi>`. `path_storage` masih `null` — berkas PDF di bucket `santan-lampiran` belum dibuat server. Audit `BERITA_ACARA/BUAT` (gagal ⇒ dihapus). Izin `berita_acara.kelola`.
- Catatan: mesin poin tahap `HASIL` (BR-605) masih menunggu integrasi usulan poin dengan `penilaian_akhir`; `master_kriteria_akhir` masih kosong — isi lewat layar `/referensi/kriteria` → `POST /api/kriteria/akhir` (RPC atomik `simpan_kriteria_akhir`, migrasi 33) atau muat dari sheet E-SANTAN (FR-SET-004).

### Kriteria charter & akhir (gelombang 31) — `api/kriteria` + RPC `simpan_kriteria_akhir`

- `GET /api/kriteria` — 5 pilar `master_kriteria_charter` (bobot tetap BR-403) + item `master_kriteria_akhir` dikelompokkan `SS` / `QCC_QCP`, plus `jumlah` & `target_jumlah` (SS 9 / QCC-QCP 11). Izin `kriteria.baca`.
- `POST /api/kriteria/akhir` — body `{ kelompok: 'SS' | 'QCC_QCP', items: [{ kode, tahap, urutan?, nama, bobot, panduan?, aktif? }] }`. Validasi: kode/nama/tahap wajib; tahap QCC_QCP ∈ DEFINE/MEASURE/ANALYZE/IMPROVE/CONTROL; bobot `0 < b ≤ 1`; **Σ bobot = 1,00** (±0,0001, BR-406); kode & urutan tidak ganda; 1–50 item. Penggantian **seluruh** item kelompok dilakukan lewat RPC `simpan_kriteria_akhir(p_kelompok, p_items, p_oleh)` (**migrasi 33**) dalam satu transaksi — trigger `trg_kriteria_akhir_total_bobot` bersifat *deferrable initially deferred* sehingga REST terpisah (delete lalu insert) tidak dapat memenuhinya. Balasan `{ ok, kelompok, jumlah, total_bobot }`. Audit `KRITERIA/AKHIR_UBAH` (nilai sebelum/sesudah seluruh item; gagal ⇒ keadaan lama dipulihkan via RPC atau hapus bila sebelumnya kosong). Izin `kriteria.kelola` (KOMITE/ADMINISTRATOR).
- Catatan DB: `simpan_kriteria_akhir` = fungsi publik ke-9 (`revoke` dari `public/anon/authenticated`, `grant execute` ke `service_role`). Teruji: 1 item bobot 1,0 → `1`; Σ 0,5 → error `Total BOBOT kriteria akhir harus 1,00 (BR-406)`; tabel kembali 0 baris setelah uji dibersihkan.

### Laporan hasil & verifikasi saving (gelombang 3b-2) `api/_lib/laporan.ts`

- `GET /api/laporan/{idea_code}` — `ide` + `penilaian_akhir` ringkas + `laporan_hasil` (atau null) + `saving` (komponen) + `realisasi` (target QCDSMPEI) + `siap_kirim` (nilai akhir ada **dan** proyek `SELESAI`, BR-501) + `boleh_ubah` (laporan belum ada atau berstatus `DRAF`/`KOREKSI`). Izin `laporan.baca`.
- `POST /api/laporan/{idea_code}` — body `{ aksi: 'SIMPAN' | 'KIRIM', nomor_sop?, tanpa_saving?, biaya_implementasi?, biaya_rutin_tahun1?, saving?: [{ komponen, dasar_perhitungan, link_data?, klaim }], realisasi?: [{ aspek, target?, sebelum, sesudah, capaian }] }`. Tim hanya boleh mengubah laporan `DRAF`/`KOREKSI` (status lain → `E-VAL-001`). `saving`/`realisasi` bersifat **ganti seluruh** bila dikirim; bila tidak dikirim nilai lama dipertahankan. `realisasi`: aspek ∈ 8 QCDSMPEI, capaian ∈ `TERCAPAI`/`SEBAGIAN`/`BELUM`, aspek tak boleh ganda. `Gross Klaim = Σ klaim`, `Net Klaim = Gross − Biaya Implementasi − Biaya Rutin tahun 1` (BR-504, `hitungKlaim`). `KIRIM` syarat BR-503: `nomor_sop`; ≥ 1 realisasi dengan `sebelum` & `sesudah`; bila bukan `tanpa_saving` → ≥ 1 komponen dengan `link_data`; belum lengkap → `E-HSL-001` + `kurang[]`. Balasan `{ laporan_id, status, gross_klaim, net_klaim, jumlah_komponen, jumlah_realisasi }`. Audit `LAPORAN/SIMPAN|KIRIM` (gagal ⇒ laporan + rincian sebelumnya dipulihkan). Izin `laporan.kelola`.
- `GET /api/verifikasi[?status=&ukuran=]` — antrean verifikasi (default `DIKIRIM`/`KOREKSI`/`TERVERIFIKASI`, terbaru `dikirim_pada` dulu) + `ide(idea_code, judul, kategori_project, status)`. Izin `saving.verifikasi` (KOMITE/FINANCE).
- `POST /api/verifikasi/{idea_code}` — body `{ keputusan: 'TERVERIFIKASI' | 'KOREKSI', catatan?, komponen?: [{ id | no, nilai_terverifikasi, jenis: HARD|SOFT }] }`. Hanya laporan `DIKIRIM` yang dapat diverifikasi. `KOREKSI` wajib `catatan` → `E-HSL-002`. `TERVERIFIKASI` mewajibkan tiap komponen bernilai terverifikasi + jenis (belum lengkap → `E-VAL-001` + `salah[]`); menghitung `Gross Terverifikasi = Σ nilai_terverifikasi`, `Net Terverifikasi = Gross − biaya implementasi − biaya rutin` (BR-504) dan `jenis_saving` (BR-506: `NON_FINANSIAL` / `HARD` / `SOFT` / `CAMPURAN`). `KOREKSI` hanya mengubah status + catatan (+ verifikator & tanggal), nilai terverifikasi tidak dihitung. Laporan berstatus `TERVERIFIKASI` terkunci permanen. Audit `SAVING/VERIFIKASI` (gagal ⇒ laporan + komponen dipulihkan). Izin `saving.verifikasi`.
- Catatan: BR-507 (hanya saving `TERVERIFIKASI` untuk laporan/dashboard/rekap) belum dipakai mesin mana pun karena dashboard masih dummy dan rekap belum membaca `laporan_hasil`; halaman UI `/hasil/laporan`, `/hasil/verifikasi`, `/charter/presentasi`, `/charter/penilaian-akhir`, `/charter/berita-acara` belum dibuat.

### Dashboard (gelombang 33) — `api/dashboard`

- `GET /api/dashboard?tahun=` — FR-108 / FR-801: agregasi nyata untuk Dashboard (menggantikan data dummy). Mengumpulkan `ide` (tahun siklus), `ide_penilaian`, `laporan_hasil` **status TERVERIFIKASI saja** (BR-507), `penilaian_akhir`, `master_karyawan` aktif, `buku_poin` tahun tsb lalu menghitung:
  - `ringkasan`: `total_ide`, `direkomendasikan` (`status_rekomendasi = DIREKOMENDASIKAN`), `proyek_dijalankan` (`status = DIJALANKAN`), `proyek_selesai` (`SELESAI`), `saving_terverifikasi` (Σ `net_terverifikasi` laporan TERVERIFIKASI milik ide tahun tsb, rupiah), `partisipasi` (pengaju ide unik ÷ karyawan aktif × 100), `karyawan_aktif`.
  - `ide_per_bulan` (12 bulan: `masuk` dari `ide.dibuat_pada`, `dinilai` & `rekomendasi` dari `ide_penilaian.tanggal_dinilai`).
  - `status_proyek`: `dijalankan`, `persiapan`, `ditunda`, `menunggu_penilaian_akhir` (`SELESAI` tanpa `penilaian_akhir`), `selesai` (`SELESAI` dengan `penilaian_akhir`), `ditutup`.
  - `aging`: antrean `status = ANTRIAN` dengan `antrean_sejak` → `b0_3` (≤ 91 hari), `b3_6` (92–183), `b6_plus` (> 183) — BR-317.
  - `saving_per_unit`: Σ `net_terverifikasi` per `ide.unit_usaha` (hanya TERVERIFIKASI).
  - `peringkat_unit`: per unit — jumlah ide, Σ `buku_poin` (dipetakan nik→unit via master), `partisipasi` (pengaju unik ÷ karyawan aktif unit × 100), urut partisipasi → poin → ide.
  - `catatan[]`: pesan bila belum ada ide/saving, plus pengingat bahwa **target saving per unit belum ada di master** (grafik menampilkan aktual terverifikasi saja).
  - Izin `dashboard.baca` (semua peran). Tanpa data pribadi — hanya agregat per unit/bulan.
- Klien web: `src/app/api/dashboard.ts` (`ambilDashboard(tahun)`); komponen grafik `IdeVsNilaiChart`, `StatusProyekDonut`, `SavingPerUnitChart`, `AgingFunnel`, `LeaderboardUnit` kini menerima prop `data?` (default data dummy `demoDashboard.ts` agar pratinjau statis tetap hidup). `DashboardPage` memuat `/api/dashboard` per tahun siklus, badge hijau `DATA /api · tahun X` bila tersambung, badge amber `DATA DUMMY` + banner saat `/api` offline.

### Master karyawan — unggah (format 12 kolom)

- `POST /api/master?action=unggah` — body JSON `{ nama_berkas, isi_base64, catatan? }` (`.xlsx` / `.xls` / `.csv` dalam base64; batas 4 MB). Format berkas (header dipetakan **berdasarkan nama**, tidak peka huruf besar/kecil): `No | REG NO | ID KARYAWAN | NAMA | UNIT USAHA | DIVISI | DEPARTEMEN | BAGIAN | JABATAN | PERAN | KODE | ROLE`. Wajib: ID KARYAWAN, NAMA, UNIT USAHA, DIVISI, DEPARTEMEN, PERAN, KODE, ROLE; header wajib hilang → `E-MK-001` + `kolom_hilang`.
- Pemetaan: REG NO → `reg_no`; **ID KARYAWAN → `id_karyawan` (kode unik + kredensial login; teks, nol di depan dipertahankan)**; PERAN → `peran_ci`; KODE → `kode_kpi` (FK `master_kpi.kode`); ROLE → `role`. Migrasi `34_master_karyawan_format_upload.sql`. Kolom lama (groupings, status_karyawan, tanggal, email, telegram) dipertahankan tetapi tidak diisi unggahan; baris baru otomatis `status_karyawan = 'Aktif'`.
- Validasi baris: `E-MK-002` (kolom wajib kosong), `E-MK-003` (ID KARYAWAN duplikat di berkas + baris asal), `E-MK-008` (panjang melebihi batas `id_karyawan` 64 / `nama` 255 / `unit_usaha` 128), `E-MK-012` (ID KARYAWAN memuat spasi/karakter selain huruf, angka, `.`, `_`, `-`), `E-MK-013` (PERAN bukan CIS2/CIS1/CIA1/NON1/NON2), `E-MK-014` (KODE tidak ada di Master KPI atau bukan milik PERAN tsb.), `E-MK-015` (ROLE bukan peran aplikasi; boleh beberapa dipisah koma, alias `PIC`, `ADMIN`).
- Baris valid → upsert per `id_karyawan`. **ROLE disinkronkan ke `pengguna_peran`**: KARYAWAN selalu aktif + peran di kolom ROLE diaktifkan (baris baru memakai cakupan bawaan: PIC_DEPARTEMEN → departemen sendiri, CI_ADVOCATE → divisi sendiri, PANELIS/KOMITE/FINANCE → semua departemen; cakupan yang sudah ada dipertahankan); peran lain yang tidak tercantum dinonaktifkan, kecuali ADMINISTRATOR milik pengunggah. Audit `MASTER_KARYAWAN/UNGGAH`, per karyawan `TAMBAH`/`UBAH`, dan `AKSES/UBAH_PERAN` untuk perubahan peran.
- Balasan: `{ unggah_id, nama_berkas, jumlah_baris, jumlah_diterima, jumlah_ditolak, gagal: [{ nomor_baris, kode, alasan }], unduh_gagal, peran_berubah, sinkron_peran, audit }`.
- `GET /api/master/karyawan/unggah/{id}/gagal` — CSV `Nomor Baris, Alasan, <kolom isi baris>` (Content-Disposition attachment). Izin `master_karyawan.baca`.
- Asumsi & batasan: kegagalan DB saat upsert → `E-MK-010` + baris log unggah ditandai `E-MK-010` (tanpa rollback penuh karena REST tanpa transaksi gabungan); baris yang sudah ter-upsert sebelum kegagalan perlu diunggah ulang (idempoten karena upsert per ID); `peran_ci` otomatis (D-02) belum dihitung mesin aturan — `peran_ci` masih diisi lewat `POST /api/akses/peran` / rencana fungsi DB.

### Poin & hadiah (gelombang 4a)

- `GET /api/poin/standar` — FR-POIN-001: seluruh parameter `standar_poin` (poin tim per band SS/QCC/QCP, poin orang per tahap, bobot peran, ambang band) + `kuota_ide_per_orang_per_tahun` dari `pengaturan_sistem`. Izin `poin.standar` (KOMITE/ADMINISTRATOR).
- `PATCH /api/poin/standar/{kunci}` — FR-POIN-006: ubah `nilai` (JSON); **tidak retroaktif** (BR-608: baris `buku_poin` lama tidak berubah). Audit `POIN/UBAH_STANDAR` (gagal ⇒ nilai dipulihkan).
- `GET /api/poin/saldo[?nik=]` — view `v_saldo_poin` (Σ MASUK − Σ DISERAHKAN − Σ ditahan). Tanpa `nik` → saldo sendiri; `nik` lain hanya KOMITE/ADMINISTRATOR/FINANCE (kalau tidak → `E-RBAC-001`).
- `GET /api/poin/buku[?nik=&tahun=&tahap=&jenis=&halaman=&ukuran=]` — buku poin append-only (FR-POIN-002); default tahun berjalan; `nik` lain mengikuti aturan yang sama dengan saldo; paginasi ≤ 200.
- `POST /api/poin/koreksi` — body `{ nik, poin (± ≠ 0, −10000…10000), alasan (wajib), tahap? (IDE/CHARTER/GAGAL/HASIL, default HASIL), id_mutasi_asal? }` → baris `buku_poin` jenis **KOREKSI** (baris lama tidak diubah — BR-601); `id_mutasi_asal` wajib milik NIK yang sama. Izin `poin.koreksi` (KOMITE). Audit `POIN/KOREKSI`; karena `buku_poin` append-only tidak bisa dihapus, kegagalan audit dibalas `E-AUDIT-001` + `id_mutasi` agar dicatat manual.
- `GET /api/poin/hadiah[?semua=true]` — katalog; default hanya `aktif` (BR-610); `semua=true` khusus KOMITE/ADMIN -> `E-RBAC-001` bila bukan. `POST /api/poin/hadiah` — upsert per `kode` (`nama`, `poin` > 0, `stok` ≥ 0, `batas_per_orang_tahun` ≥ 0 | null, `link_foto`, `keterangan`, `aktif`), izin `poin.hadiah.kelola`, audit `POIN/HADIAH` BUAT/UBAH.
- `POST /api/poin/tukar` — body `{ kode }` atau `{ hadiah_id }`: hadiah harus aktif, stok > 0, batas per orang per tahun belum tercapai (menghitung `DIAJUKAN`/`SIAP_DIAMBIL`/`DISERAHKAN` tahun berjalan), saldo cukup (view). Membuat `penukaran_hadiah` `DIAJUKAN` dengan nomor `TH-<tahun>-<base36 waktu>` → **poin ditahan**. Audit `POIN/AJUKAN_TUKAR` (gagal ⇒ penukaran dihapus). Balasan memuat `saldo_sebelum`/`saldo_setelah`.
- `GET /api/poin/penukaran[?status=&nik=&semua=true&halaman=&ukuran=]` — daftar penukaran (embed `katalog_hadiah(kode,nama)`); pengguna biasa hanya miliknya; `semua=true` khusus KOMITE/ADMIN.
- `POST /api/poin/penukaran/status` — body `{ id, ke, catatan? }`; transisi sah (BR-609): `DIAJUKAN → SIAP_DIAMBIL` (set `diproses_oleh`), `SIAP_DIAMBIL → DISERAHKAN` (set `tanggal_proses`, **stok hadiah −1** dengan update bersyarat `stok = lama` agar tidak balapan), `DIAJUKAN | SIAP_DIAMBIL → DIBATALKAN` (catatan wajib → poin kembali penuh). Transisi lain → `E-VAL-001` + daftar `diizinkan`. Izin `poin.kelola`; audit `POIN/UBAH_PENUKARAN` (gagal ⇒ status & stok dipulihkan).
- Belum diimplementasikan di G4a: **hitung poin tertinggal** dan penulisan poin otomatis tahap HASIL/GAGAL — sudah dikerjakan di G4b (di bawah).

### Poin & hadiah — gelombang 4b (poin tertinggal, BR-611)

- `api/_lib/poinHitung.ts` — fungsi murni: `bandSkorDari(nilai, 70, 84.9)` (BR-408), `bagiPoinTim(poinTim, tim, bobotPeran)` (BR-604: `floor(poin_tim × bobot ÷ total_bobot)`, sisa ke **KETUA** atau bobot terbesar, bobot 0 = tanpa poin), `bacaStandar(rows)` (uraikan `standar_poin` → poin tim per band, poin orang per tahap, bobot peran, ambang), `poinTimUntuk`, `poinOrangUntuk`.
- `api/_lib/poinUsulan.ts` — `hitungUsulan(tahun)` (pure-read, tidak menulis):
  - **IDE berpoin**: ide dengan penilaian LOLOS & `NILAI ≥ 65` → poin `poin_orang[kat].IDE` untuk pengusul, urut `tanggal_dinilai`, dibatasi kuota `poin.kuota_ide_per_orang_per_tahun` (0 = tanpa batas; kelebihan dicatat di `catatan`, BR-606).
  - **IDE tidak direkomendasikan / gugur**: `poin_orang[kat].TOLAK` (jika > 0) → sumber `IDE_TIDAK_DIREKOMENDASIKAN` / `IDE_GUGUR`.
  - **CHARTER**: presentasi terakhir `DISETUJUI` → `poin_orang[kat].SETUJU` untuk tiap anggota tim ber-bobot > 0 yang `ditambahkan_pada ≤ diputuskan_pada` (beku, BR-607).
  - **GAGAL**: ide `gagal = true` → `poin_orang[kat].GAGAL` untuk anggota tim ber-bobot > 0.
  - Dedup terhadap `buku_poin` tahun tsb. dengan kunci `${nik}|${tahap}|${sumber}|${ide_id}`; tahap **HASIL** belum dihitung (menunggu nilai akhir FR-AKH-003).
- `GET·POST /api/poin/tertinggal` — body/kueri `{ tahun? }`; izin `poin.koreksi` (KOMITE); balasan `{ tahun, kuota_ide, usulan:[{kunci, nik, nama, dept, tahap, kategori, peran, poin, sumber, keterangan, ide_id}], per_tahap, catatan }`.
- `POST /api/poin/terapkan` — body `{ tahun?, pilih: string[] }`; server **menghitung ulang** usulan (angka klien tidak dipercaya), menyaring `pilih`, lalu menulis `buku_poin` jenis **MASUK** (`dicatat_oleh` = Komite) per 100 baris; audit `POIN/TERAPKAN_POIN` (jumlah, total poin, kunci, id mutasi); kegagalan audit ⇒ `E-AUDIT-001` + `id_mutasi` (baris append-only tidak dapat dihapus).

### Rekap capaian CI & ekspor 16 kolom POJS (gelombang 5a)

- `api/_lib/rekap.ts` — `KOLOM_EKSPOR_16` (urutan & judul persis BR-707), `hitungScore(formula_jenis, nilai, target, bobot)` (MIN_RASIO_CAP / RASIO_TANPA_CAP / NILAI_PER100_CAP; NILAI null ⇒ SCORE 0 — BR-703), `checksumRekap` (sha256 32 hex), `formatDataPendukung` (format D-03: `• <Judul> [<KATEGORI> - <FASE> (<progres>%)]` dipisah `; `, bisa ditambah `(saving terverifikasi Rp…)`), `progresDariStatus`, `susunEkspor` (matriks 16 kolom + validasi BR-708: kolom wajib & duplikat NIK dengan nama berbeda ⇒ `E-REK-001`).
- `POST /api/rekap/hitung` — body `{ tahun? }`; izin `rekap.kelola` (KOMITE/ADMINISTRATOR). Membuat `rekap_proses` **DRAF** + `rekap_baris` untuk karyawan aktif per `(NIK, KODE KPI)`: `PERAN CI` dari `master_karyawan.peran_ci` (default `NON1`), KPI diambil dari `master_kpi` aktif untuk PERAN tsb.; **NILAI** dihitung hanya untuk `NON1-3` / `NON2-3` (= jumlah ide diajukan tahun siklus); KODE lain `NILAI = "-"` (null) & `SCORE = 0` (BR-703) karena data pengukuran (progres proyek, pelatihan, workshop, post-test) belum tersedia. `total_nilai` = Σ score per karyawan (0–1; `status_internal` (D-06) dihitung DB, tidak diekspor). `DATA PENDUKUNG` dari ide terkait (pengusul + tim, maks 10). Balasan `{ rekap_id, tahun_siklus, status: 'DRAF', jumlah_karyawan, jumlah_baris, checksum }`; audit `REKAP/HITUNG`.
- `GET /api/rekap[?tahun=]` — daftar 20 proses terakhir tahun tsb.; `GET /api/rekap?rekap_id=…` — `proses` + `baris` (maks 5000, urut `urutan`);
- `POST /api/rekap/final` — body `{ rekap_id }`: ubah ke **FINAL** (`difinalkan_oleh/pada`); menolak bila sudah ada FINAL lain di tahun yang sama (partial unique index DB). Audit `REKAP/FINAL` (gagal ⇒ status dikembalikan ke DRAF).
- `POST /api/rekap/ekspor` — body `{ rekap_id?, tahun?, filter?: { unit?, divisi?, departemen? } }`: memilih rekap (FINAL diutamakan, lalu yang terbaru), menyaring baris sesuai filter, menyusun **16 kolom** tanpa kolom internal (BR-705), validasi `E-REK-001`, mencatat `ekspor_log` (`mode = UNDUH_EXCEL`, `nama_berkas = ekspor-pojs-<tahun>-<8 id>.xlsx`, `checksum`, `filter`, `oleh`) + audit `EKSPOR/EKSPOR_POJS`. Balasan memuat `header` + `rows` — berkas `.xlsx` dibentuk di klien (SheetJS) lalu diunduh.
- Klien web: `src/app/api/rekap.ts` (`hitungRekap`, `daftarRekap`, `ambilRekap`, `finalkanRekap`, `eksporPojs`, `daftarKirim`, `kirimPojs`, `ubahStatusKirim`) dipakai halaman `/rekap/capaian` (PR-801), `/rekap/ekspor` (PR-802 — berkas `.xlsx` dibentuk SheetJS di klien dari `header` + `rows`) dan `/rekap/kirim` (PR-803).
- `GET /api/rekap/kirim?tahun=` — batch `kirim_pojs_batch` tahun tsb. (unit → versi terbaru dulu, maks 200) + `rekap_final` tahun tsb. (`id, status, jumlah_baris, checksum, difinalkan_pada`; null bila belum ada FINAL). Izin `rekap.kelola`.
- `POST /api/rekap/kirim` — body `{ rekap_id?, tahun?, unit?, versi? }` (FR-REK-007, BR-712, PR-803). Rekap wajib **FINAL** (`rekap_id` non-FINAL atau belum ada FINAL → `E-VAL-001`). Baris rekap FINAL dikelompokkan per `UNIT USAHA` (semua unit, atau `unit` tertentu yang harus ada di rekap → detail `tersedia[]`). Validasi isi: `ID KARYAWAN`/`NAMA` wajib, duplikat NIK + nama beda → `E-REK-001`; `TARGET > 0` & `SCORE 0–10` (constraint `kirim_pojs_baris`). Per unit: `checksum` payload (sha256 32 hex); cari batch `(tahun, unit)`:
  - **checksum sama dengan batch terakhir** (versi kosong) → **idempoten**: batch itu dipakai ulang; bila `BELUM_DIKIRIM` dikirim jadi `TERKIRIM`, bila sudah terkirim tidak ada perubahan (tanpa baris baru).
  - **checksum berbeda** → batch baru `versi = terakhir + 1` (`BELUM_DIKIRIM`, `jumlah_baris`), insert `kirim_pojs_baris` (chunk 500: `urutan` lokal 1..n, `nik`, `nama`, `kode_kpi`, `nilai`, `bobot`, `target`, `score`, `data_pendukung`, `rekap_baris_id`) lalu dikirim.
  - `versi` eksplisit: versi yang sudah ada & checksum beda → `E-VAL-001` (`checksum_tersimpan` vs `checksum_baru`); versi ≤ versi terakhir (belum ada) → `E-VAL-001` (`versi_terakhir`).
  - "Kirim" = update batch → `TERKIRIM`, `percobaan + 1`, `dikirim_oleh/pada`, `status_diperbarui_oleh/pada` (constraint `kirim_pojs_batch_kirim_cek` & `_status_cek`).
  - Setiap aksi kirim/baru dicatat `ekspor_log` mode `KIRIM_OTOMATIS` (`jumlah_baris`, `checksum`, `filter {unit, versi, baru}`, `oleh`). Audit `KIRIM_POJS/KIRIM` (entitas REKAP; gagal ⇒ batch baru + log dihapus & status batch lama dikembalikan). Balasan 200 `{ ok, rekap_id, tahun_siklus, unit_diproses, hasil: [{ unit_usaha, versi, status, jumlah_baris, checksum, baru, dikirim }] }`.
  - **Belum ada**: pengiriman HTTP nyata ke POJS, retry/backoff otomatis, job terjadwal — `TERKIRIM` kini berarti antrean siap kirim (tabel + log + audit lengkap).
- `POST /api/rekap/kirim/status` — body `{ batch_id, status: 'TERKIRIM' | 'DIVERIFIKASI' | 'REVISI' | 'DITOLAK', catatan? }` (BR-713). Batch wajib sudah pernah dikirim (`dikirim_oleh/pada` terisi; bila belum → `E-VAL-001`); mengisi `status_diperbarui_oleh/pada` + `catatan`. Perbaikan isi dilakukan di SANTAN lalu kirim ulang lewat `POST /api/rekap/kirim` (versi baru) — bukan edit di POJS. Audit `KIRIM_POJS/STATUS` (gagal ⇒ status lama dipulihkan). Izin `rekap.kelola`.
- Catatan: mesin penetapan `PERAN` CI otomatis (FR-REK-001/D-02, BR-702) belum dibuat; `NILAI` non-ide membutuhkan data pengukuran (progres proyek, pelatihan, kehadiran workshop, post-test) yang alurnya belum dibangun. Kirim POJS sudah tercatat di `kirim_pojs_batch`/`kirim_pojs_baris` + `ekspor_log` — tinggal integrasi HTTP nyata ke POJS (retry/backoff, Go-Live).

## 3. Format galat

```json
{ "error": { "kode": "E-RBAC-001", "pesan": "Tidak berwenang atas aksi ini", "detail": { "aksi": "audit.baca" } } }
```

| Kode | HTTP | Kapan |
|---|---|---|
| `E-AUTH-001` | 401 | `id_karyawan` tidak ada di master |
| `E-AUTH-002` | 403 | karyawan / akun aplikasi nonaktif |
| `E-AUTH-003` | 401 | 4 digit NIK salah |
| `E-AUTH-004` | 401 | cookie hilang / kedaluwarsa / dicabut (cookie ikut dihapus) |
| `E-RBAC-001` | 403 | peran tidak memenuhi matriks izin |
| `E-AUDIT-001` | 500 | gagal menulis `audit_trail` (perubahan dikompensasi/dibalik) |
| `E-SET-001` | 400 | tipe `nilai` parameter tidak sesuai tipe tersimpan |
| `E-KPI-001` | 409 | Σ BOBOT per PERAN ≠ 1,00 (ditolak trigger DB) |
| `E-KPI-003` | 422 | `TARGET` ≤ 0 |
| `E-VAL-001` | 400 | body/kueri tidak valid, atau metode tidak didukung (405 + header `Allow`) |
| `E-SRV-001` | 500 | galat database tak terduga |

## 4. Audit & atomisitas (FR-AUDIT-001)

- Setiap endpoint mutasi menulis `audit_trail` lewat `catatAudit()` (`api/_lib/audit.ts`) dengan `nilai_sebelum` → `nilai_sesudah` hanya untuk kolom yang berubah.
- Karena REST Supabase tidak dapat membungkus dua pernyataan dalam satu transaksi, endpoint mutasi memakai **kompensasi**: bila penulisan audit gagal, perubahan dibalik lalu dibalas `E-AUDIT-001`.
- Rencana penyempurnaan: memindahkan pola "ubah + audit" ke fungsi `plpgsql` (mis. `santan_ubah_kpi(...)`) agar benar-benar satu transaksi.

## 5. Integrasi frontend

- `src/app/auth/api.ts` — `loginServer()`, `sesiServer()`, `logoutServer()`; mendeteksi `/api` tidak tersedia (balasan bukan JSON, mis. preview Figma Make) → `{ offline: true }`.
- `FormLogin` memanggil `/api/auth/login`; bila offline → jatuh ke **mode demo lokal** (`pinSesuaiDemo`, sesi `localStorage`). Bila server menolak → pesan galat server ditampilkan apa adanya.
- `AppFrame` memanggil `/api/auth/logout` saat pengguna keluar (tidak ditunggu; keluar lokal tetap jalan).

## 6. Uji manual (contoh)

```powershell
# 1) login (ganti ID dengan karyawan aktif di master_karyawan)
curl -i -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" `
  -d '{\"id_karyawan\":\"20180123\",\"pin\":\"0123\"}'

# 2) sesi (pakai cookie dari Set-Cookie langkah 1)
curl -i http://localhost:3000/api/auth/sesi -H "Cookie: santan_sesi=<token>"

# 3) audit (butuh peran KOMITE/ADMINISTRATOR)
curl -i "http://localhost:3000/api/audit?ukuran=25&halaman=1" -H "Cookie: santan_sesi=<token>"
```

## 7. Belum diimplementasikan (gelombang berikutnya)

Override `PERAN` CI per karyawan (FR-MK-011, D-02) + alasan, draft ideation (`ide_draft`, FR-IDE-003), berkas PDF berita acara di `santan-lampiran`, BR-507 pada dashboard/rekap, poin otomatis tahap HASIL (butuh nilai akhir), mesin PERAN CI otomatis (FR-REK-001, BR-702), integrasi HTTP kirim POJS (pengiriman nyata + retry/backoff, PR-803 lanjutan), dokumen/template (`dokumen`, FR-DOK-001) & notifikasi (FR-NOTIF-001). Skema G2–G5 sudah tersedia; kontraknya sudah tercatat di FRD §5.
### Profil karyawan

- `GET /api/auth?action=profil` membaca nama, jabatan, divisi, departemen, role master, dan foto pengguna dari master karyawan berdasarkan sesi server.
- `POST /api/auth?action=profil` menyimpan foto pengguna sendiri. Body: `{ foto_profil }` berupa data URL JPEG (maksimal 350.000 karakter); respons sama seperti GET. Memerlukan migrasi `35_foto_profil.sql`.
