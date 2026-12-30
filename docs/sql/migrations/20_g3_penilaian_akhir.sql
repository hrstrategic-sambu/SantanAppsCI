-- =============================================================================
-- 20_g3_penilaian_akhir.sql
-- SANTAN — G3 (Penilaian Akhir & Rincian Item)
-- PR : PR-504, PR-505
-- BR : BR-406, BR-408, BR-409
-- =============================================================================

create table public.penilaian_akhir (
  id              uuid primary key default gen_random_uuid(),
  ide_id          uuid not null references public.ide(id) on delete cascade,
  sesi_id         uuid references public.sesi_penilaian(id) on delete set null,
  kelompok        public.kelompok_kriteria not null,
  nilai_akhir     numeric(5,2) not null,
  band_poin       public.band_poin not null,
  ditetapkan_oleh text not null,
  ditetapkan_pada timestamptz not null default now(),
  catatan         text,
  constraint penilaian_akhir_ide_unik unique (ide_id),
  constraint penilaian_akhir_nilai_cek check (nilai_akhir >= 0 and nilai_akhir <= 100),
  constraint penilaian_akhir_band_cek check (
    (band_poin = 'TERTINGGI' and nilai_akhir > 84.9)
    or (band_poin = 'TENGAH' and nilai_akhir >= 70 and nilai_akhir <= 84.9)
    or (band_poin = 'DASAR' and nilai_akhir < 70)
  )
);

comment on table public.penilaian_akhir is
  'Nilai akhir konsensus Komite CI (BR-408) + band poin tim. Satu baris per ide.';
comment on column public.penilaian_akhir.band_poin is
  'TERTINGGI (>84,9) / TENGAH (70-84,9) / DASAR (<70) — BR-408, dipakai pemetaan poin G4';

create or replace function public.periksa_kelompok_penilaian_akhir()
returns trigger
language plpgsql
as $$
declare
  v_kat public.kategori_project;
begin
  select kategori_project into v_kat from public.ide where id = new.ide_id;

  if v_kat is null then
    raise exception 'ide % belum memiliki KATEGORI PROJECT (BR-307)', new.ide_id;
  end if;

  if (v_kat = 'SS' and new.kelompok <> 'SS')
     or (v_kat <> 'SS' and new.kelompok <> 'QCC_QCP') then
    raise exception 'kelompok kriteria % tidak sesuai KATEGORI PROJECT % (BR-406)',
      new.kelompok, v_kat;
  end if;

  return new;
end;
$$;

comment on function public.periksa_kelompok_penilaian_akhir() is
  'Menjaga kelompok kriteria (SS vs QCC_QCP) sesuai kategori proyek ide (BR-406)';

create trigger trg_penilaian_akhir_kelompok
  before insert or update on public.penilaian_akhir
  for each row
  execute function public.periksa_kelompok_penilaian_akhir();

create table public.penilaian_akhir_item (
  id                 uuid primary key default gen_random_uuid(),
  penilaian_akhir_id uuid not null references public.penilaian_akhir(id) on delete cascade,
  kriteria_kode      text not null,
  nilai_item         numeric(6,2) not null,
  constraint penilaian_akhir_item_unik unique (penilaian_akhir_id, kriteria_kode),
  constraint penilaian_akhir_item_nilai_cek check (nilai_item >= 0 and nilai_item <= 100)
);

comment on table public.penilaian_akhir_item is
  'Rincian nilai konsensus per item kriteria akhir (BR-406); kriteria_kode mengacu master_kriteria_akhir.kode.';
