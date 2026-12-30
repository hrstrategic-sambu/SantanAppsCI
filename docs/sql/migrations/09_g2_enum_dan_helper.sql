-- =============================================================================
-- 09_g2_enum_dan_helper.sql
-- SANTAN — Gelombang G2 (Ideation & Implementasi)
-- PR : PR-301, PR-303, PR-401, PR-402, PR-404
-- BR : BR-301, BR-304, BR-311, BR-313, BR-314, BR-316, BR-318
-- =============================================================================

-- Enum bersama G2 --------------------------------------------------------------
create type public.aspek_qcdsmpei as enum (
  'QUALITY', 'COST', 'DELIVERY', 'SAFETY', 'MORALE', 'PRODUCTIVITY', 'ENVIRONMENT', 'IMAGE'
);
create type public.status_tindak_lanjut as enum (
  'ANTRIAN', 'PERSIAPAN_PERSETUJUAN', 'DIJALANKAN', 'SELESAI', 'DITUNDA', 'DITUTUP'
);
create type public.rekomendasi_ide as enum (
  'DIREKOMENDASIKAN', 'PERLU_REVISI_PEMATANGAN', 'TIDAK_DIREKOMENDASIKAN'
);
create type public.hasil_gate as enum ('LOLOS', 'GUGUR');
create type public.peran_tim as enum (
  'CI_SPONSOR', 'CI_ADVOCATE', 'KETUA', 'ANGGOTA', 'AHLI_PENDUKUNG'
);
create type public.kendala_tunda as enum (
  'ANGGARAN', 'MATERIAL_SPAREPART', 'ORANG_SDM', 'BUTUH_DEPT_LAIN', 'LAINNYA'
);
create type public.penyebab_penutupan as enum (
  'TEKNIS_TIDAK_MEMUNGKINKAN', 'BIAYA_ANGGARAN', 'SDM_WAKTU',
  'PRIORITAS_BERUBAH', 'DITOLAK_PANELIS_PIMPINAN', 'LAINNYA'
);

comment on type public.aspek_qcdsmpei is 'Aspek target QCDSMPEI (BR-301)';
comment on type public.status_tindak_lanjut is 'Status tindak lanjut / papan Kanban (BR-311)';
comment on type public.rekomendasi_ide is 'Rekomendasi penilaian ide (BR-306)';
comment on type public.peran_tim is 'Peran anggota tim proyek (BR-316)';

-- Fungsi penjaga log append-only (dipakai riwayat status; dipakai ulang G4) ----
create or replace function public.tolak_ubah_log()
returns trigger
language plpgsql
as $$
begin
  raise exception
    'Tabel % bersifat append-only (BR-318, BR-601): operasi % ditolak', tg_table_name, tg_op
    using errcode = '42501';
end;
$$;

comment on function public.tolak_ubah_log() is
  'Trigger penjaga: menolak UPDATE/DELETE pada tabel log (riwayat status, buku poin)';

-- Tambahan kolom kode departemen untuk pembentukan IDEA CODE -------------------
alter table public.master_departemen add column kode_dept text;

comment on column public.master_departemen.kode_dept is
  'Kode singkat departemen untuk IDEA CODE, mis. DRP -> ID-2026-DRP-07 (BR-303)';

create index master_departemen_kode_idx on public.master_departemen (kode_dept);
