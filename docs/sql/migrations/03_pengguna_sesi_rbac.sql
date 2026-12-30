-- =============================================================================
-- 03_pengguna_sesi_rbac.sql
-- SANTAN — G1 Fondasi
-- PR : PR-101 (Autentikasi & Sesi), PR-102 (RBAC), PR-103 (Cakupan Data)
-- BR : BR-101, BR-102, BR-103, BR-104, BR-105, BR-106, BR-809, D-08
-- =============================================================================

-- Akun aplikasi (dibuat Administrator; Fase Demo: login ID Karyawan + 4 digit terakhir NIK)
create table public.pengguna_aplikasi (
  id              uuid primary key default gen_random_uuid(),
  id_karyawan     text not null references public.master_karyawan(id_karyawan)
                    on update cascade on delete restrict,
  pin_hash        text,
  aktif           boolean not null default true,
  dibuat_pada     timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now(),
  constraint pengguna_aplikasi_id_karyawan_unik unique (id_karyawan)
);

comment on column public.pengguna_aplikasi.pin_hash is
  'Opsional. Fase Demo memverifikasi 4 digit terakhir ID Karyawan (D-08); kolom ini disiapkan untuk OTP/PIN Go-Live';

-- Peran aplikasi + cakupan (BR-102, BR-103, BR-105)
create table public.pengguna_peran (
  id                  uuid primary key default gen_random_uuid(),
  id_karyawan         text not null references public.master_karyawan(id_karyawan)
                        on update cascade on delete cascade,
  peran               public.peran_aplikasi not null,
  semua_departemen    boolean not null default false,
  cakupan_divisi      text[] not null default '{}',
  cakupan_departemen  text[] not null default '{}',
  aktif               boolean not null default true,
  diberikan_pada      timestamptz not null default now(),
  diberikan_oleh      text,
  constraint pengguna_peran_unik unique (id_karyawan, peran),
  constraint pengguna_peran_cakupan_cek check (
    semua_departemen
    or cardinality(cakupan_divisi) > 0
    or cardinality(cakupan_departemen) > 0
    or peran in ('KARYAWAN', 'ADMINISTRATOR')
  )
);

comment on table public.pengguna_peran is
  'Peran aplikasi + cakupan data (BR-102). semua_departemen = cakupan seluruh departemen (Komite CI, Administrator)';

-- Sesi login (token disimpan sebagai hash; cookie HttpOnly di klien — D-08, BR-809)
create table public.sesi_pengguna (
  id               uuid primary key default gen_random_uuid(),
  id_karyawan      text not null references public.master_karyawan(id_karyawan)
                     on update cascade on delete cascade,
  token_hash       text not null,
  dibuat_pada      timestamptz not null default now(),
  kedaluwarsa_pada timestamptz not null,
  dicabut_pada     timestamptz,
  ip               text,
  user_agent       text,
  constraint sesi_pengguna_token_hash_unik unique (token_hash),
  constraint sesi_pengguna_masa_cek check (kedaluwarsa_pada > dibuat_pada)
);

create index sesi_pengguna_karyawan_idx on public.sesi_pengguna (id_karyawan, kedaluwarsa_pada);

create trigger trg_pengguna_aplikasi_diperbarui
  before update on public.pengguna_aplikasi
  for each row
  execute function public.set_diperbarui_pada();
