-- =============================================================================
-- 10_g2_kriteria_dan_nomor_urut.sql
-- SANTAN — G2 (Ideation & Implementasi)
-- PR : PR-303 (gate + skoring), PR-301 (IDEA CODE)
-- BR : BR-304 (4 kriteria gugur aktif), BR-305 (3 aspek 30/30/40), BR-303
-- =============================================================================

-- Kriteria gugur (gatekeeper) — master terkelola -------------------------------
create table public.master_kriteria_gugur (
  kode        text primary key,
  urutan      smallint not null,
  nama        text not null,
  aktif       boolean not null default true,
  dibuat_pada timestamptz not null default now(),
  constraint master_kriteria_gugur_urutan_unik unique (urutan)
);

comment on table public.master_kriteria_gugur is
  'Kriteria gugur penilaian ide (BR-304). 4 kriteria aktif; 1 nonaktif (Plagiat/Duplikasi Ilegal).';

insert into public.master_kriteria_gugur (kode, urutan, nama, aktif) values
  ('PLAGIAT_DUPLIKASI_ILEGAL', 1, 'Plagiat/Duplikasi Ilegal', false),
  ('K3_SAFETY',                2, 'K3 (Safety)', true),
  ('KOMPLAIN_FASILITAS',       3, 'Komplain Fasilitas', true),
  ('KEBIJAKAN_REGULASI',       4, 'Kebijakan & Regulasi Perusahaan', true),
  ('SEKADAR_RESTORASI',        5, 'Sekadar ''Restorasi'' (Fungsi Semula)', true)
on conflict (kode) do nothing;

-- Kriteria skoring 3 aspek (bobot 30/30/40) -----------------------------------
create table public.master_kriteria_skor (
  kode        text primary key,
  urutan      smallint not null,
  nama        text not null,
  bobot       numeric(5,4) not null,
  aktif       boolean not null default true,
  dibuat_pada timestamptz not null default now(),
  constraint master_kriteria_skor_urutan_unik unique (urutan),
  constraint master_kriteria_skor_bobot_cek check (bobot > 0 and bobot <= 1)
);

comment on table public.master_kriteria_skor is
  'Kriteria skoring ideation (BR-305): Problem Definition 30%, Impact & Scope 30%, ROI sederhana 40%.';

insert into public.master_kriteria_skor (kode, urutan, nama, bobot, aktif) values
  ('PROBLEM_DEFINITION', 1, 'Problem Definition', 0.30, true),
  ('IMPACT_SCOPE',       2, 'Impact & Scope',      0.30, true),
  ('ROI_SEDERHANA',      3, 'ROI sederhana',       0.40, true)
on conflict (kode) do nothing;

-- Nomor urut IDEA CODE per (tahun, kode departemen) ---------------------------
create table public.ide_nomor_urut (
  tahun         smallint not null,
  kode_dept     text not null,
  urut_terakhir integer not null default 0,
  primary key (tahun, kode_dept),
  constraint ide_nomor_urut_cek check (tahun between 2020 and 2100 and urut_terakhir >= 0)
);

comment on table public.ide_nomor_urut is
  'Penghitung nomor urut IDEA CODE per (tahun, kode_dept) — BR-303; dipakai buat_idea_code()';

create or replace function public.buat_idea_code(p_tahun smallint, p_kode_dept text)
returns text
language plpgsql
as $$
declare
  v_kode text := upper(btrim(p_kode_dept));
  v_urut integer;
begin
  if v_kode is null or v_kode !~ '^[A-Z0-9]{2,6}$' then
    raise exception 'Kode departemen tidak valid untuk IDEA CODE: %', p_kode_dept;
  end if;

  insert into public.ide_nomor_urut (tahun, kode_dept, urut_terakhir)
  values (p_tahun, v_kode, 1)
  on conflict (tahun, kode_dept)
  do update set urut_terakhir = public.ide_nomor_urut.urut_terakhir + 1
  returning urut_terakhir into v_urut;

  return 'ID-' || p_tahun::text || '-' || v_kode || '-' || lpad(v_urut::text, 2, '0');
end;
$$;

comment on function public.buat_idea_code(smallint, text) is
  'Menghasilkan IDEA CODE unik ID-<tahun>-<dept>-<urut> secara atomik (BR-303)';
