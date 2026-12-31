-- =============================================================================
-- 34_master_karyawan_format_upload.sql
-- SANTAN — Format unggah Master Karyawan 12 kolom
-- Format berkas: No | REG NO | ID KARYAWAN | NAMA | UNIT USAHA | DIVISI | DEPARTEMEN |
--                BAGIAN | JABATAN | PERAN | KODE | ROLE
-- Pemetaan kolom:
--   REG NO       → master_karyawan.reg_no
--   ID KARYAWAN  → master_karyawan.id_karyawan  (kode unik + kredensial login)
--   NAMA … JABATAN → nama, unit_usaha, divisi, departemen, bagian, jabatan
--   PERAN        → master_karyawan.peran_ci (enum peran_ci: CIS2/CIS1/CIA1/NON1/NON2)
--   KODE         → master_karyawan.kode_kpi (master_kpi.kode, harus milik PERAN yang sama)
--   ROLE         → master_karyawan.role (peran aplikasi, dipisah koma) + disinkronkan ke pengguna_peran
-- Kolom lama (groupings, status_karyawan, join_date, tgl_efektif, no_telegram, corporate_email,
-- reg_no_ap1, reg_no_ap2, keterangan_status_karyawan) DIPERTAHANKAN untuk data historis dan
-- tidak lagi diisi unggahan. status_karyawan baris baru otomatis 'Aktif'.
-- =============================================================================

-- KODE KPI karyawan
alter table public.master_karyawan
  add column if not exists kode_kpi text;

-- master_kpi.kode sudah unik (constraint master_kpi_kode_unik, migrasi 02).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'master_karyawan_kode_kpi_fk') then
    alter table public.master_karyawan
      add constraint master_karyawan_kode_kpi_fk foreign key (kode_kpi)
      references public.master_kpi (kode) on update cascade on delete set null;
  end if;
end $$;

create index if not exists master_karyawan_kode_kpi_idx on public.master_karyawan (kode_kpi);

-- ID KARYAWAN = kode unik & kredensial login: teks tanpa spasi (nol di depan dipertahankan).
-- NOT VALID: hanya berlaku untuk baris baru/diubah agar data lama tidak menggagalkan migrasi.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'master_karyawan_id_karyawan_format') then
    alter table public.master_karyawan
      add constraint master_karyawan_id_karyawan_format
      check (id_karyawan ~ '^[A-Za-z0-9._-]+$') not valid;
  end if;
end $$;

-- KODE harus milik PERAN yang sama (contoh: CIS2-1 hanya untuk PERAN CIS2).
create or replace function public.cek_kode_kpi_peran()
returns trigger
language plpgsql
as $$
begin
  if new.kode_kpi is not null and not exists (
    select 1 from public.master_kpi k where k.kode = new.kode_kpi and k.peran = new.peran_ci
  ) then
    raise exception 'KODE % tidak sesuai PERAN %', new.kode_kpi, coalesce(new.peran_ci::text, '(kosong)')
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_master_karyawan_kode_kpi on public.master_karyawan;
create trigger trg_master_karyawan_kode_kpi
  before insert or update of kode_kpi, peran_ci on public.master_karyawan
  for each row
  execute function public.cek_kode_kpi_peran();

comment on column public.master_karyawan.id_karyawan is
  'ID KARYAWAN — kode unik karyawan sekaligus kredensial login (username). Disimpan sebagai teks; nol di depan dipertahankan.';
comment on column public.master_karyawan.reg_no is 'REG NO pada berkas unggah.';
comment on column public.master_karyawan.peran_ci is 'PERAN pada berkas unggah (peran_ci).';
comment on column public.master_karyawan.kode_kpi is 'KODE pada berkas unggah (master_kpi.kode); harus sesuai PERAN.';
comment on column public.master_karyawan.role is
  'ROLE pada berkas unggah: peran aplikasi (peran_aplikasi), dipisah koma bila lebih dari satu. Disinkronkan ke pengguna_peran saat unggah.';
