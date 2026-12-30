-- =============================================================================
-- 29_g5_enum.sql
-- SANTAN — Gelombang G5 (Rekap Capaian CI, Ekspor POJS, Kirim Otomatis)
-- PR : PR-801, PR-802, PR-803
-- BR : BR-701…BR-713
-- =============================================================================

create type public.status_rekap as enum ('DRAF', 'FINAL');
create type public.status_kirim_pojs as enum (
  'BELUM_DIKIRIM', 'TERKIRIM', 'DIVERIFIKASI', 'REVISI', 'DITOLAK'
);
create type public.mode_ekspor as enum ('UNDUH_EXCEL', 'KIRIM_OTOMATIS');

comment on type public.status_rekap is
  'Status proses rekap (BR-712): hanya rekap FINAL yang boleh dikirim ke POJS';
comment on type public.status_kirim_pojs is
  'Status kirim batch POJS (BR-712, BR-713): Belum dikirim / Terkirim / Diverifikasi / Revisi / Ditolak';
comment on type public.mode_ekspor is
  'Mode ekspor (BR-711, BR-712): unduh Excel manual atau kirim otomatis';
