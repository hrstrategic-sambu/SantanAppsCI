-- =============================================================================
-- 16_g3_kriteria.sql
-- SANTAN — G3
-- PR : PR-502 (penilaian charter), PR-504 (penilaian akhir), PR-105 (pengaturan kriteria)
-- BR : BR-403 (5 pilar 20/20/15/20/25), BR-404 (ambang), BR-406 (9/11 item), NFR-09
-- =============================================================================

-- Kriteria charter 5 pilar (bobot BR-403, Σ = 1,00) ---------------------------
create table public.master_kriteria_charter (
  kode        text primary key,
  urutan      smallint not null,
  nama        text not null,
  bobot       numeric(6,4) not null,
  panduan     jsonb,
  aktif       boolean not null default true,
  dibuat_pada timestamptz not null default now(),
  constraint master_kriteria_charter_urutan_unik unique (urutan),
  constraint master_kriteria_charter_bobot_cek check (bobot > 0 and bobot <= 1)
);

comment on table public.master_kriteria_charter is
  '5 pilar penilaian charter (BR-403). nilai_pilar = bobot x skor(1-5) x 20; total 0-100.';

insert into public.master_kriteria_charter (kode, urutan, nama, bobot) values
  ('KETAJAMAN_JUDUL',                1, 'Ketajaman Judul & Analisis Tema', 0.20),
  ('FORMULASI_TARGET_SMART',         2, 'Formulasi Target (SMART)', 0.20),
  ('KELAYAKAN_KOMPOSISI_TIM',        3, 'Kelayakan & Komposisi Tim', 0.15),
  ('RENCANA_KERJA_TIME_SCHEDULE',    4, 'Rencana Kerja & Time Schedule (5W2H, DMAIC)', 0.20),
  ('POTENSI_BENEFIT_PREDIKSI_RISIKO', 5, 'Potensi Benefit & Prediksi Risiko', 0.25)
on conflict (kode) do nothing;

-- Kriteria penilaian akhir (SS 9 item / QCC-QCP 11 item DMAIC) ----------------
-- Item & bobot TIDAK di-seed: dimuat dari sumber E-SANTAN (Lampiran C: KRITERIA AKHIR SS,
-- KRITERIA AKHIR QCC-QCP) atau diisi Komite melalui PR-105 (FR-SET-004) agar tidak mengarang data.
create table public.master_kriteria_akhir (
  id          uuid primary key default gen_random_uuid(),
  kode        text not null,
  kelompok    public.kelompok_kriteria not null,
  tahap       text not null,
  urutan      smallint not null,
  nama        text not null,
  bobot       numeric(6,4) not null,
  panduan     jsonb,
  aktif       boolean not null default true,
  dibuat_pada timestamptz not null default now(),
  constraint master_kriteria_akhir_kode_unik unique (kode),
  constraint master_kriteria_akhir_urutan_unik unique (kelompok, urutan),
  constraint master_kriteria_akhir_bobot_cek check (bobot > 0 and bobot <= 1),
  constraint master_kriteria_akhir_tahap_cek check (
    kelompok <> 'QCC_QCP' or tahap in ('DEFINE', 'MEASURE', 'ANALYZE', 'IMPROVE', 'CONTROL')
  )
);

comment on table public.master_kriteria_akhir is
  'Kriteria penilaian akhir (BR-406): SS 9 item (4 grup), QCC/QCP 11 item DMAIC. Item dimuat dari sheet E-SANTAN / diisi Komite.';

-- Total bobot 1,00 (charter per tabel; akhir per kelompok) — deferred ----------
create or replace function public.periksa_total_bobot_kriteria()
returns trigger
language plpgsql
as $$
declare
  v_total numeric;
  v_kel public.kelompok_kriteria;
begin
  select coalesce(sum(bobot), 0) into v_total from public.master_kriteria_charter where aktif;
  if exists (select 1 from public.master_kriteria_charter where aktif)
     and abs(v_total - 1.0) > 0.0001 then
    raise exception 'Total BOBOT kriteria charter harus 1,00 (BR-403); saat ini %', v_total;
  end if;

  for v_kel in select distinct kelompok from public.master_kriteria_akhir where aktif loop
    select coalesce(sum(bobot), 0) into v_total
      from public.master_kriteria_akhir where aktif and kelompok = v_kel;
    if abs(v_total - 1.0) > 0.0001 then
      raise exception 'Total BOBOT kriteria akhir kelompok % harus 1,00 (BR-406); saat ini %',
        v_kel, v_total;
    end if;
  end loop;

  return null;
end;
$$;

create constraint trigger trg_kriteria_charter_total_bobot
  after insert or update or delete on public.master_kriteria_charter
  deferrable initially deferred
  for each row
  execute function public.periksa_total_bobot_kriteria();

create constraint trigger trg_kriteria_akhir_total_bobot
  after insert or update or delete on public.master_kriteria_akhir
  deferrable initially deferred
  for each row
  execute function public.periksa_total_bobot_kriteria();

-- Ambang status skor charter (BR-404) sebagai parameter ------------------------
insert into public.pengaturan_sistem (kunci, nilai, keterangan) values
  ('charter.ambang_high_potential', '85'::jsonb, 'BR-404: total skor > 85 -> APPROVED (High Potential)'),
  ('charter.ambang_standard',       '70'::jsonb, 'BR-404: 70-85 -> APPROVED (Standard)'),
  ('charter.ambang_revised',        '50'::jsonb, 'BR-404: 50-69 -> REVISED; < 50 -> REJECTED / DROP')
on conflict (kunci) do nothing;
