-- =============================================================================
-- 30_g5_rekap.sql
-- SANTAN — G5 (Rekap Capaian CI per karyawan per KODE KPI)
-- PR : PR-801
-- BR : BR-701 (1 baris per ID KARYAWAN+KODE KPI), BR-702 (PERAN), BR-703 (NILAI "-" -> SCORE 0),
--      BR-705 (STATUS & TOTAL NILAI tidak diekspor), BR-206/BR-709 (nama/divisi/dept dari master), D-06
-- =============================================================================

create table public.rekap_proses (
  id               uuid primary key default gen_random_uuid(),
  tahun_siklus     smallint not null,
  status           public.status_rekap not null default 'DRAF',
  jumlah_karyawan  integer not null default 0,
  jumlah_baris     integer not null default 0,
  checksum         text,
  dihitung_oleh    text not null,
  dihitung_pada    timestamptz not null default now(),
  difinalkan_oleh  text,
  difinalkan_pada  timestamptz,
  catatan          text,
  constraint rekap_proses_tahun_cek check (tahun_siklus between 2020 and 2100),
  constraint rekap_proses_jumlah_cek check (jumlah_karyawan >= 0 and jumlah_baris >= 0),
  constraint rekap_proses_final_cek check (
    status = 'DRAF' or (difinalkan_oleh is not null and difinalkan_pada is not null)
  )
);

comment on table public.rekap_proses is
  'Header proses rekap capaian CI per tahun siklus (BR-701). Maksimal satu rekap FINAL per tahun (partial unique index).';

create unique index rekap_proses_final_uidx
  on public.rekap_proses (tahun_siklus) where status = 'FINAL';

create index rekap_proses_tahun_idx on public.rekap_proses (tahun_siklus, dihitung_pada desc);

create table public.rekap_baris (
  id                  uuid primary key default gen_random_uuid(),
  rekap_id            uuid not null references public.rekap_proses(id) on delete cascade,
  urutan              integer not null,
  nik                 text not null references public.master_karyawan(id_karyawan)
                        on update cascade on delete restrict,
  nama_lengkap        text not null,
  unit_usaha          text not null,
  divisi              text not null,
  departemen          text not null,
  peran               public.peran_ci not null,
  definisi_peran      text not null,
  kode_kpi            text not null references public.master_kpi(kode) on update cascade,
  indikator_penilaian text not null,
  definisi            text not null,
  metode_pengukuran   text not null,
  nilai               numeric(12,4),
  bobot               numeric(6,4) not null,
  target              numeric(12,4) not null,
  uom                 text not null,
  score               numeric(8,4) not null default 0,
  formula_score       text not null,
  total_nilai         numeric(8,4) not null default 0,
  status_internal     text generated always as (
                        case when total_nilai >= 0.7
                             then 'NILAI LEBIH DARI 70%'
                             else 'NILAI KURANG DARI 70%' end
                      ) stored,
  data_pendukung      text,
  constraint rekap_baris_unik unique (rekap_id, nik, kode_kpi),
  constraint rekap_baris_urutan_unik unique (rekap_id, urutan),
  constraint rekap_baris_urutan_cek check (urutan >= 1),
  constraint rekap_baris_target_cek check (target > 0),
  constraint rekap_baris_nilai_cek check (
    nilai is null or (nilai >= 0 and nilai <= 100000)
  ),
  constraint rekap_baris_score_cek check (score >= 0 and score <= 10),
  constraint rekap_baris_total_cek check (total_nilai >= 0 and total_nilai <= 10),
  constraint rekap_baris_nilai_kosong_cek check (nilai is not null or score = 0)
);

comment on table public.rekap_baris is
  'Rekap internal (Lampiran B.1, 19 kolom) — satu baris per (ID KARYAWAN, KODE KPI) (BR-701). nilai NULL = "-" dan score 0 (BR-703). status_internal (D-06) & total_nilai TIDAK diekspor (BR-705).';
comment on column public.rekap_baris.data_pendukung is
  'Rangkuman proyek CI karyawan dengan format baku D-03 (lihat FR-REK-005); dipakai untuk kolom DATA PENDUKUNG pada ekspor 16 kolom';
comment on column public.rekap_baris.status_internal is
  'Kolom generated (D-06): NILAI LEBIH DARI 70% bila total_nilai >= 0,7; tidak pernah diekspor (BR-705)';

create index rekap_baris_rekap_idx  on public.rekap_baris (rekap_id, urutan);
create index rekap_baris_nik_idx    on public.rekap_baris (nik);
create index rekap_baris_kpi_idx    on public.rekap_baris (kode_kpi);
create index rekap_baris_cakupan_idx on public.rekap_baris (unit_usaha, divisi, departemen);
