-- =============================================================================
-- 17_g3_pelatihan.sql
-- SANTAN — G3 (Pelatihan CI)
-- PR : PR-203
-- BR : BO-06, BR-703, Lampiran A.2 (sumber NILAI CIA1-2, CIA1-3, NON1-1, NON1-2,
--      NON2-1, NON2-4, CIS2-2, CIS2-3), D-09
-- =============================================================================

create table public.pelatihan (
  id              uuid primary key default gen_random_uuid(),
  judul           text not null,
  tanggal         date not null,
  nama_trainer    text,
  status          public.status_pelatihan not null default 'RENCANA',
  keterangan      text,
  dibuat_oleh     text not null,
  dibuat_pada     timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now(),
  constraint pelatihan_unik unique (judul, tanggal),
  constraint pelatihan_judul_cek check (length(btrim(judul)) between 1 and 255)
);

comment on table public.pelatihan is
  'Pelaksanaan pelatihan CI (PR-203). status RENCANA/TERLAKSANA dipakai CIA1-2 (terlaksana : direncanakan).';

create index pelatihan_tanggal_idx on public.pelatihan (tanggal desc);
create index pelatihan_status_idx  on public.pelatihan (status);

create trigger trg_pelatihan_diperbarui
  before update on public.pelatihan
  for each row
  execute function public.set_diperbarui_pada();

create table public.pelatihan_peserta (
  id             uuid primary key default gen_random_uuid(),
  pelatihan_id   uuid not null references public.pelatihan(id) on delete cascade,
  nik            text not null references public.master_karyawan(id_karyawan)
                   on update cascade on delete restrict,
  nama           text not null,
  departemen     text,
  kehadiran      boolean not null default false,
  nilai_post_test numeric(5,2),
  umpan_balik    smallint,
  constraint pelatihan_peserta_unik unique (pelatihan_id, nik),
  constraint pelatihan_peserta_post_test_cek check (
    nilai_post_test is null or (nilai_post_test >= 0 and nilai_post_test <= 100)
  ),
  constraint pelatihan_peserta_umpan_cek check (
    umpan_balik is null or (umpan_balik between 1 and 5)
  )
);

comment on table public.pelatihan_peserta is
  'Kehadiran, nilai post-test (%), dan umpan balik peserta (skala 1-5) per pelatihan — Lampiran A.2.';

create index pelatihan_peserta_nik_idx on public.pelatihan_peserta (nik);
create index pelatihan_peserta_pelatihan_idx on public.pelatihan_peserta (pelatihan_id, kehadiran);
