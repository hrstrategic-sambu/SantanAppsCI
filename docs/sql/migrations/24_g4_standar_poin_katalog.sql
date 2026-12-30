-- =============================================================================
-- 24_g4_standar_poin_katalog.sql
-- SANTAN — G4
-- PR : PR-701 (Standar Poin), PR-704 (Katalog Hadiah)
-- BR : BR-603 (poin tim), BR-604 (bobot peran), BR-605 (poin per tahap), BR-610, BR-408, NFR-09
-- =============================================================================

-- Standar poin sebagai parameter (kunci -> nilai JSON) -------------------------
create table public.standar_poin (
  kunci           text primary key,
  nilai           jsonb not null,
  keterangan      text,
  diperbarui_pada timestamptz not null default now(),
  diperbarui_oleh text,
  constraint standar_poin_kunci_isi check (length(btrim(kunci)) between 1 and 64)
);

comment on table public.standar_poin is
  'Parameter poin terkelola (BR-603/604/605). Perubahan hanya berlaku ke depan: baris buku_poin yang sudah tercatat tidak berubah (BR-608).';

create trigger trg_standar_poin_diperbarui
  before update on public.standar_poin
  for each row
  execute function public.set_diperbarui_pada();

insert into public.standar_poin (kunci, nilai, keterangan) values
  ('poin_tim.SS',  '[10, 20, 30]'::jsonb,   'BR-603: poin tim SS untuk band dasar / tengah / tertinggi'),
  ('poin_tim.QCC', '[100, 150, 200]'::jsonb, 'BR-603: poin tim QCC'),
  ('poin_tim.QCP', '[150, 200, 250]'::jsonb, 'BR-603: poin tim QCP'),
  ('poin_orang.SS',  '{"IDE":1,"TOLAK":0,"SETUJU":0,"GAGAL":1}'::jsonb, 'BR-605: poin per orang per tahap — SS'),
  ('poin_orang.QCC', '{"IDE":1,"TOLAK":1,"SETUJU":2,"GAGAL":2}'::jsonb, 'BR-605: poin per orang per tahap — QCC'),
  ('poin_orang.QCP', '{"IDE":1,"TOLAK":1,"SETUJU":2,"GAGAL":2}'::jsonb, 'BR-605: poin per orang per tahap — QCP'),
  ('bobot_peran', '{"KETUA":3,"ANGGOTA":2,"AHLI_PENDUKUNG":1,"CI_SPONSOR":1,"CI_ADVOCATE":0}'::jsonb,
   'BR-604: bobot peran (CI ADVOCATE 0 = tanpa poin)'),
  ('band_skor.ambang_tengah',  '70'::jsonb,   'BR-408/BR-603: band tengah mulai 70'),
  ('band_skor.ambang_tinggi',  '84.9'::jsonb, 'BR-408/BR-603: band tertinggi di atas 84,9')
on conflict (kunci) do nothing;

-- Katalog hadiah (BR-610) -----------------------------------------------------
create table public.katalog_hadiah (
  id                     uuid primary key default gen_random_uuid(),
  kode                   text not null,
  nama                   text not null,
  poin                   integer not null,
  stok                   integer not null default 0,
  batas_per_orang_tahun  integer,
  link_foto              text,
  keterangan             text,
  aktif                  boolean not null default true,
  dibuat_pada            timestamptz not null default now(),
  diperbarui_pada        timestamptz not null default now(),
  constraint katalog_hadiah_kode_unik unique (kode),
  constraint katalog_hadiah_poin_cek check (poin > 0),
  constraint katalog_hadiah_stok_cek check (stok >= 0),
  constraint katalog_hadiah_batas_cek check (batas_per_orang_tahun is null or batas_per_orang_tahun >= 0),
  constraint katalog_hadiah_nama_cek check (length(btrim(nama)) between 1 and 255)
);

comment on table public.katalog_hadiah is
  'Katalog hadiah (BR-610). Hadiah nonaktif (aktif=false) tidak tampil di portal; stok berkurang saat diserahkan.';

create trigger trg_katalog_hadiah_diperbarui
  before update on public.katalog_hadiah
  for each row
  execute function public.set_diperbarui_pada();
