-- =============================================================================
-- 23_g4_enum.sql
-- SANTAN — Gelombang G4 (Poin & Hadiah, Dokumen, Notifikasi)
-- PR : PR-701…PR-706, PR-106, PR-107
-- BR : BR-601, BR-602, BR-609, BR-611, F-14, F-19
-- =============================================================================

create type public.jenis_mutasi_poin as enum ('MASUK', 'KOREKSI');
create type public.tahap_poin as enum ('IDE', 'CHARTER', 'GAGAL', 'HASIL');
create type public.status_penukaran as enum (
  'DIAJUKAN', 'SIAP_DIAMBIL', 'DISERAHKAN', 'DIBATALKAN'
);
create type public.kategori_dokumen as enum (
  'MATERI', 'TEMPLATE', 'PANDUAN', 'REFERENSI_PROJECT'
);
create type public.untuk_dokumen as enum ('SEMUA', 'KARYAWAN', 'PIC', 'KOMITE');
create type public.jenis_perlu_tindakan as enum (
  'JADWALKAN_PRESENTASI_CHARTER', 'JADWALKAN_PENILAIAN_AKHIR', 'PROYEK_ANTREAN',
  'LAPORAN_BELUM_DIKIRIM', 'VERIFIKASI_MENUNGGU'
);

comment on type public.jenis_mutasi_poin is
  'Jenis baris Buku Poin (BR-601): MASUK (perolehan) atau KOREKSI (pembetulan, tidak menghapus baris lama)';
comment on type public.tahap_poin is
  'Tahap perolehan poin (BR-602): IDE, CHARTER, GAGAL, HASIL';
comment on type public.status_penukaran is
  'Status penukaran hadiah (BR-609): DIAJUKAN (poin ditahan) -> SIAP_DIAMBIL -> DISERAHKAN (poin dipotong) atau DIBATALKAN (poin kembali)';
comment on type public.jenis_perlu_tindakan is
  'Jenis notifikasi "perlu tindakan" (BR-802, PR-107)';
