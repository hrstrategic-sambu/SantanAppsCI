-- Migrasi skema autentikasi Password untuk tabel pengguna_aplikasi
-- Menggantikan alur login berbasis 4 digit terakhir NIK menjadi password kustom
-- dengan password default awal: sambugroup#1967 (wajib diganti saat login pertama).

ALTER TABLE pengguna_aplikasi
  ADD COLUMN IF NOT EXISTS password_hash TEXT,
  ADD COLUMN IF NOT EXISTS wajib_ganti_password BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS password_diubah_pada TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS gagal_login_berturut INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS dikunci_hingga TIMESTAMPTZ;

-- Pastikan indeks pencarian berdasarkan id_karyawan tersedia
CREATE INDEX IF NOT EXISTS idx_pengguna_aplikasi_id_karyawan
  ON pengguna_aplikasi (id_karyawan);

-- Catatan reset password oleh HR / Tim CI (melalui endpoint POST /api/auth/reset-password
-- atau query manual berikut bila diperlukan):
-- UPDATE pengguna_aplikasi
-- SET password_hash = NULL,
--     wajib_ganti_password = TRUE,
--     gagal_login_berturut = 0,
--     dikunci_hingga = NULL
-- WHERE id_karyawan = '<ID_KARYAWAN>';
