-- =============================================================================
-- 02_master_kpi.sql
-- SANTAN — G1 Fondasi
-- PR : PR-202 (Master KPI CI 16 KODE), PR-801 (rekap memakai definisi ini)
-- BR : BR-209, BR-701, BR-704, Lampiran A.1 & A.2, D-04, D-05
-- =============================================================================

create table public.master_kpi (
  id                  uuid primary key default gen_random_uuid(),
  kode                text not null,
  peran               public.peran_ci not null,
  definisi_peran      text not null,
  indikator_penilaian text not null,
  definisi            text not null,
  bobot               numeric(6,4) not null,
  target_default      numeric(12,4) not null,
  satuan              text not null,
  metode_pengukuran   text not null,
  aturan              text,
  formula             text not null,
  formula_jenis       text not null,
  ber_cap             boolean not null,
  urutan              smallint not null,
  aktif               boolean not null default true,
  dibuat_pada         timestamptz not null default now(),
  diperbarui_pada     timestamptz not null default now(),
  diperbarui_oleh     text,
  constraint master_kpi_kode_unik unique (kode),
  constraint master_kpi_kode_format check (kode ~ '^[A-Z0-9]+-[0-9]+$'),
  constraint master_kpi_bobot_cek check (bobot > 0 and bobot <= 1),
  constraint master_kpi_target_cek check (target_default > 0),
  constraint master_kpi_formula_jenis_cek check (
    formula_jenis in ('MIN_RASIO_CAP', 'RASIO_TANPA_CAP', 'NILAI_PER100_CAP')
  ),
  constraint master_kpi_cap_konsisten_cek check (
    (formula_jenis = 'RASIO_TANPA_CAP' and ber_cap = false)
    or (formula_jenis <> 'RASIO_TANPA_CAP' and ber_cap = true)
  ),
  constraint master_kpi_urutan_unik unique (urutan)
);

comment on table public.master_kpi is
  'Master 16 KODE KPI CI (Lampiran A.1/A.2; BR-209). formula_jenis menentukan cara hitung SCORE di FRD.';
comment on column public.master_kpi.formula_jenis is
  'MIN_RASIO_CAP = MIN(NILAI/TARGET,1)*BOBOT | RASIO_TANPA_CAP = NILAI/TARGET*BOBOT | NILAI_PER100_CAP = MIN((NILAI/100)/TARGET,1)*BOBOT (D-05)';
comment on column public.master_kpi.ber_cap is
  'true bila SCORE dibatasi MIN(...,1) — CIS2-4 & CIA1-2 tanpa cap (D-05)';

create index master_kpi_peran_idx on public.master_kpi (peran);

create trigger trg_master_kpi_diperbarui
  before update on public.master_kpi
  for each row
  execute function public.set_diperbarui_pada();

-- Aturan Σ BOBOT per PERAN = 1,00 (Lampiran A.1 catatan 1; BR-209).
-- Constraint trigger DEFERRABLE agar pemeriksaan dilakukan saat COMMIT sehingga
-- penyisipan 16 baris dalam satu transaksi tetap sah.
create or replace function public.periksa_total_bobot_kpi()
returns trigger
language plpgsql
as $$
declare
  r_peran public.peran_ci;
  v_total numeric;
begin
  for r_peran in
    select distinct peran from public.master_kpi where aktif
  loop
    select coalesce(sum(bobot), 0)
      into v_total
      from public.master_kpi
     where aktif and peran = r_peran;

    if abs(v_total - 1.0) > 0.0001 then
      raise exception
        'Total BOBOT untuk PERAN % harus 1,00 (BR-209, Lampiran A.1); saat ini %',
        r_peran, v_total;
    end if;
  end loop;
  return null;
end;
$$;

comment on function public.periksa_total_bobot_kpi() is
  'Menjaga Σ bobot per PERAN = 1,00 (Lampiran A.1 catatan 1)';

create constraint trigger trg_master_kpi_total_bobot
  after insert or update or delete on public.master_kpi
  deferrable initially deferred
  for each row
  execute function public.periksa_total_bobot_kpi();
