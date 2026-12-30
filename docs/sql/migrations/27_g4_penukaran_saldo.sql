-- =============================================================================
-- 27_g4_penukaran_saldo.sql
-- SANTAN — G4 (Penukaran Hadiah + View Saldo)
-- PR : PR-705 (Penukaran Hadiah), PR-703 (Saldo & Buku Besar)
-- BR : BR-609 (status & penahanan poin), BR-610 (stok & batas), BR-601
-- =============================================================================

create table public.penukaran_hadiah (
  id             uuid primary key default gen_random_uuid(),
  nomor          text not null,
  tanggal_aju    timestamptz not null default now(),
  nik            text not null references public.master_karyawan(id_karyawan)
                   on update cascade on delete restrict,
  nama           text not null,
  dept           text,
  hadiah_id      uuid not null references public.katalog_hadiah(id) on delete restrict,
  poin           integer not null,
  status         public.status_penukaran not null default 'DIAJUKAN',
  diproses_oleh  text,
  tanggal_proses timestamptz,
  catatan        text,
  tahun_siklus   smallint not null,
  constraint penukaran_hadiah_nomor_unik unique (nomor),
  constraint penukaran_hadiah_poin_cek check (poin > 0),
  constraint penukaran_hadiah_tahun_cek check (tahun_siklus between 2020 and 2100),
  constraint penukaran_hadiah_status_cek check (
    (status = 'DIAJUKAN' and diproses_oleh is null and tanggal_proses is null)
    or (status = 'SIAP_DIAMBIL' and diproses_oleh is not null)
    or (status = 'DISERAHKAN' and diproses_oleh is not null and tanggal_proses is not null)
    or (status = 'DIBATALKAN' and catatan is not null and length(btrim(catatan)) > 0)
  )
);

comment on table public.penukaran_hadiah is
  'Penukaran hadiah (BR-609): DIAJUKAN = poin ditahan; DISERAHKAN = poin dipotong + stok berkurang; DIBATALKAN = poin kembali penuh (catatan wajib).';

create index penukaran_hadiah_nik_idx    on public.penukaran_hadiah (nik, tahun_siklus);
create index penukaran_hadiah_status_idx on public.penukaran_hadiah (status, tanggal_aju desc);
create index penukaran_hadiah_hadiah_idx on public.penukaran_hadiah (hadiah_id);

-- Saldo poin per karyawan: masuk - terpakai - ditahan -------------------------
create view public.v_saldo_poin as
select
  k.id_karyawan                                                   as nik,
  k.nama                                                          as nama,
  coalesce(bp.masuk, 0)::bigint                                   as total_masuk,
  coalesce(pk.terpakai, 0)::bigint                                as total_terpakai,
  coalesce(pk.ditahan, 0)::bigint                                 as total_ditahan,
  (coalesce(bp.masuk, 0) - coalesce(pk.terpakai, 0)
     - coalesce(pk.ditahan, 0))::bigint                           as saldo
from public.master_karyawan k
left join (
  select nik, sum(poin) as masuk
    from public.buku_poin
   group by nik
) bp on bp.nik = k.id_karyawan
left join (
  select nik,
         sum(case when status = 'DISERAHKAN' then poin else 0 end)                as terpakai,
         sum(case when status in ('DIAJUKAN', 'SIAP_DIAMBIL') then poin else 0 end) as ditahan
    from public.penukaran_hadiah
   group by nik
) pk on pk.nik = k.id_karyawan;

comment on view public.v_saldo_poin is
  'Saldo poin per karyawan = Σ buku_poin (masuk − koreksi) − Σ DISERAHKAN − Σ ditahan (DIAJUKAN/SIAP_DIAMBIL) — FR-POIN-007';

revoke all on public.v_saldo_poin from anon, authenticated;
grant select on public.v_saldo_poin to service_role;
