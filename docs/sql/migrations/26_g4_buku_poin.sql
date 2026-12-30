-- =============================================================================
-- 26_g4_buku_poin.sql
-- SANTAN — G4 (Buku Poin append-only)
-- PR : PR-702 (Buku Poin), PR-703 (saldo)
-- BR : BR-601 (append-only, koreksi), BR-602 (tahap), BR-604 (pembagian poin tim),
--      BR-607 (poin IDE/CHARTER beku), BR-608 (standar poin tidak retroaktif)
-- =============================================================================

create table public.buku_poin (
  id             uuid primary key default gen_random_uuid(),
  tanggal        timestamptz not null default now(),
  nik            text not null references public.master_karyawan(id_karyawan)
                   on update cascade on delete restrict,
  nama           text not null,
  dept           text,
  jenis          public.jenis_mutasi_poin not null,
  sumber         text,
  kategori       public.kategori_project,
  peran          public.peran_tim,
  poin           integer not null,
  keterangan     text,
  dicatat_oleh   text not null,
  tahap          public.tahap_poin not null,
  ide_id         uuid references public.ide(id) on delete set null,
  tahun_siklus   smallint not null,
  id_mutasi_asal uuid references public.buku_poin(id) on delete set null,
  constraint buku_poin_poin_cek check (poin between -10000 and 10000 and poin <> 0),
  constraint buku_poin_tahun_cek check (tahun_siklus between 2020 and 2100),
  constraint buku_poin_koreksi_cek check (
    jenis <> 'KOREKSI' or (keterangan is not null and length(btrim(keterangan)) > 0)
  )
);

comment on table public.buku_poin is
  'Buku Poin append-only (BR-601). Kesalahan tidak diedit: dibuat baris KOREKSI (id_mutasi_asal menunjuk baris asal). Poin IDE/CHARTER beku (BR-607); perubahan standar poin tidak mengubah baris lama (BR-608).';
comment on column public.buku_poin.peran is
  'Peran dalam tim proyek (KETUA/ANGGOTA/AHLI_PENDUKUNG/CI_SPONSOR/CI_ADVOCATE) — dipakai pembagian poin tim (BR-604)';
comment on column public.buku_poin.id_mutasi_asal is
  'Untuk jenis KOREKSI: merujuk baris yang dikoreksi (BR-601)';

create index buku_poin_nik_idx     on public.buku_poin (nik, tahun_siklus);
create index buku_poin_tahap_idx   on public.buku_poin (tahap, tahun_siklus);
create index buku_poin_tanggal_idx on public.buku_poin (tanggal desc);
create index buku_poin_ide_idx     on public.buku_poin (ide_id);

create trigger trg_buku_poin_append_only
  before update or delete on public.buku_poin
  for each row
  execute function public.tolak_ubah_log();
