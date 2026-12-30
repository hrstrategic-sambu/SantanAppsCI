-- =============================================================================
-- 00_fondasi_enum_fungsi.sql
-- SANTAN — Fase Demo, Gelombang G1 (Fondasi)
-- PR : PR-102 (RBAC), PR-104 (audit trail)
-- BR : BR-102, BR-307, BR-702, BR-803, NFR-04
-- Isi: tipe enum bersama + fungsi utilitas (trigger stempel waktu, penjaga audit).
-- =============================================================================

-- ENUM ------------------------------------------------------------------------
create type public.peran_ci as enum ('CIS2', 'CIS1', 'CIA1', 'NON1', 'NON2');
create type public.peran_aplikasi as enum (
  'KARYAWAN', 'PIC_DEPARTEMEN', 'CI_ADVOCATE', 'PANELIS', 'KOMITE', 'FINANCE', 'ADMINISTRATOR'
);
create type public.kategori_project as enum ('SS', 'QCC', 'QCP');

comment on type public.peran_ci is
  'PERAN CI karyawan (BRD Lampiran A.1, BR-702, D-02)';
comment on type public.peran_aplikasi is
  'Peran aplikasi SANTAN (PRD PR-102, BR-102, BR-105)';
comment on type public.kategori_project is
  'Kategori proyek CI (BR-307): SS, QCC, QCP';

-- FUNGSI UTILITAS -------------------------------------------------------------
create or replace function public.set_diperbarui_pada()
returns trigger
language plpgsql
as $$
begin
  new.diperbarui_pada := now();
  return new;
end;
$$;

comment on function public.set_diperbarui_pada() is
  'Trigger BEFORE UPDATE: mengisi kolom diperbarui_pada dengan now()';

create or replace function public.tolak_perubahan_audit()
returns trigger
language plpgsql
as $$
begin
  raise exception
    'audit_trail bersifat append-only (BR-803, NFR-04): operasi % ditolak', tg_op
    using errcode = '42501';
end;
$$;

comment on function public.tolak_perubahan_audit() is
  'Trigger penjaga: menolak UPDATE/DELETE pada tabel audit_trail';
