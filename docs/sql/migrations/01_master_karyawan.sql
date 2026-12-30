-- =============================================================================
-- 01_master_karyawan.sql
-- SANTAN — G1 Fondasi
-- PR : PR-201 (Upload Master Karyawan), PR-105 (master unit/departemen), PR-202 terkait PERAN
-- BR : BR-201..BR-208, BR-102, BR-207, D-01, D-02, Lampiran E
-- =============================================================================

-- Master referensi unit & departemen (F-15; sumber "saran isi" Unit Usaha untuk D-01)
create table public.master_unit_usaha (
  id          uuid primary key default gen_random_uuid(),
  nama        text not null,
  aktif       boolean not null default true,
  dibuat_pada timestamptz not null default now(),
  constraint master_unit_usaha_nama_unik unique (nama),
  constraint master_unit_usaha_nama_isi check (length(btrim(nama)) between 1 and 128)
);

create table public.master_departemen (
  id          uuid primary key default gen_random_uuid(),
  unit_usaha  text not null,
  divisi      text not null,
  departemen  text not null,
  aktif       boolean not null default true,
  dibuat_pada timestamptz not null default now(),
  constraint master_departemen_unik unique (unit_usaha, divisi, departemen)
);

-- Log unggah master karyawan (F-01, PR-201)
create table public.master_karyawan_unggah (
  id              uuid primary key default gen_random_uuid(),
  nama_berkas     text not null,
  ukuran_berkas   integer,
  jumlah_baris    integer not null default 0,
  jumlah_diterima integer not null default 0,
  jumlah_ditolak  integer not null default 0,
  diunggah_oleh   text not null,
  diunggah_pada   timestamptz not null default now(),
  catatan         text,
  constraint master_karyawan_unggah_ukuran_cek check (ukuran_berkas is null or ukuran_berkas >= 0),
  constraint master_karyawan_unggah_jumlah_cek check (jumlah_baris >= 0 and jumlah_diterima >= 0 and jumlah_ditolak >= 0)
);

create table public.master_karyawan_unggah_gagal (
  id          bigserial primary key,
  unggah_id   uuid not null references public.master_karyawan_unggah(id) on delete cascade,
  nomor_baris integer not null,
  alasan      text not null,
  data        jsonb
);

create index master_karyawan_unggah_gagal_unggah_idx
  on public.master_karyawan_unggah_gagal (unggah_id, nomor_baris);

-- Master karyawan (rujukan utama seluruh modul; kunci unik = ID Karyawan)
create table public.master_karyawan (
  id                          uuid primary key default gen_random_uuid(),
  id_karyawan                 text not null,
  nama                        text not null,
  unit_usaha                  text not null,
  divisi                      text not null,
  departemen                  text not null,
  bagian                      text,
  jabatan                     text,
  role                        text,
  groupings                   text,
  status_karyawan             text not null default 'Aktif',
  keterangan_status_karyawan  text,
  reg_no                      text,
  reg_no_ap1                  text,
  reg_no_ap2                  text,
  join_date                   date,
  tgl_efektif                 date,
  no_telegram                 text,
  corporate_email             text,
  aktif                       boolean generated always as (lower(btrim(status_karyawan)) = 'aktif') stored,
  peran_ci                    public.peran_ci,
  peran_ci_override           boolean not null default false,
  peran_ci_alasan             text,
  peran_ci_ditetapkan_pada    timestamptz,
  peran_ci_ditetapkan_oleh    text,
  unggah_id                   uuid references public.master_karyawan_unggah(id) on delete set null,
  dibuat_pada                 timestamptz not null default now(),
  diperbarui_pada             timestamptz not null default now(),
  diperbarui_oleh             text,
  constraint master_karyawan_id_karyawan_unik unique (id_karyawan),
  constraint master_karyawan_id_karyawan_isi check (length(btrim(id_karyawan)) between 1 and 64),
  constraint master_karyawan_nama_isi check (length(btrim(nama)) between 1 and 255),
  constraint master_karyawan_unit_usaha_isi check (length(btrim(unit_usaha)) between 1 and 128),
  constraint master_karyawan_override_peran_cek check (peran_ci_override = false or peran_ci is not null),
  constraint master_karyawan_override_alasan_cek check (
    peran_ci_override = false
    or (peran_ci_alasan is not null and length(btrim(peran_ci_alasan)) > 0)
  )
);

comment on table public.master_karyawan is
  'Master karyawan SANTAN (rujukan utama NAMA/DIVISI/DEPARTEMEN; BR-204, BR-206, BR-709)';
comment on column public.master_karyawan.aktif is
  'Turunan Status Karyawan; hanya karyawan aktif dihitung pada rekap (BR-207)';
comment on column public.master_karyawan.peran_ci_override is
  'true = PERAN CI ditetapkan manual Administrator (D-02) dan tidak ditimpa mesin aturan';

create index master_karyawan_cakupan_idx on public.master_karyawan (unit_usaha, divisi, departemen);
create index master_karyawan_nama_idx    on public.master_karyawan (lower(nama));
create index master_karyawan_aktif_idx   on public.master_karyawan (aktif);
create index master_karyawan_peran_ci_idx on public.master_karyawan (peran_ci);

create trigger trg_master_karyawan_diperbarui
  before update on public.master_karyawan
  for each row
  execute function public.set_diperbarui_pada();
