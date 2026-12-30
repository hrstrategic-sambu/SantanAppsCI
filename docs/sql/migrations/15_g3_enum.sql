-- =============================================================================
-- 15_g3_enum.sql
-- SANTAN — Gelombang G3 (Charter, Panelis, Penilaian Akhir, Laporan & Saving)
-- PR : PR-203, PR-501…PR-506, PR-601, PR-602
-- BR : BR-401…BR-410, BR-501…BR-507
-- =============================================================================

create type public.kelompok_kriteria as enum ('SS', 'QCC_QCP');
create type public.status_skor_charter as enum (
  'APPROVED_HIGH_POTENTIAL', 'APPROVED_STANDARD', 'REVISED', 'REJECTED_DROP'
);
create type public.keputusan_presentasi as enum (
  'DIJADWALKAN', 'DISETUJUI', 'REVISI', 'DITOLAK'
);
create type public.jenis_sesi as enum ('PRESENTASI_CHARTER', 'PENILAIAN_AKHIR');
create type public.status_sesi as enum ('TERJADWAL', 'DIBUKA', 'DITUTUP');
create type public.band_poin as enum ('DASAR', 'TENGAH', 'TERTINGGI');
create type public.status_laporan as enum ('DRAF', 'DIKIRIM', 'TERVERIFIKASI', 'KOREKSI');
create type public.jenis_saving_komponen as enum ('HARD', 'SOFT');
create type public.jenis_saving_total as enum (
  'NON_FINANSIAL', 'HARD', 'SOFT', 'CAMPURAN'
);
create type public.capaian_target as enum ('TERCAPAI', 'SEBAGIAN', 'BELUM');
create type public.status_pelatihan as enum ('RENCANA', 'TERLAKSANA', 'DIBATALKAN');

comment on type public.kelompok_kriteria is
  'Kelompok kriteria penilaian akhir: SS (9 item) atau QCC_QCP (11 item DMAIC) — BR-406';
comment on type public.status_skor_charter is
  'Status skor charter (BR-404): >85 High Potential; 70-85 Standard; 50-69 Revised; <50 Rejected/Drop';
comment on type public.band_poin is
  'Band poin tim dari nilai akhir (BR-408): >84,9 TERTINGGI; 70-84,9 TENGAH; <70 DASAR';
comment on type public.jenis_saving_total is
  'Jenis saving laporan terverifikasi (BR-506): NON_FINANSIAL, HARD, SOFT, CAMPURAN';
