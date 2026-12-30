-- =============================================================================
-- 08_rls_hardening.sql
-- SANTAN — G1 Fondasi
-- PR : PR-102 (RBAC), PR-103 (cakupan), PR-104 (audit)
-- BR : BR-106, BR-809, NFR-03, NFR-04
-- Strategi Fase Demo: RLS aktif + TIDAK ADA policy permissive untuk anon/authenticated
-- => default deny; seluruh akses data hanya lewat server (/api) dengan service_role
--    yang tetap memverifikasi peran & cakupan (BR-106, BR-809).
-- =============================================================================

alter table public.master_unit_usaha            enable row level security;
alter table public.master_departemen            enable row level security;
alter table public.master_karyawan_unggah       enable row level security;
alter table public.master_karyawan_unggah_gagal enable row level security;
alter table public.master_karyawan              enable row level security;
alter table public.master_kpi                   enable row level security;
alter table public.pengguna_aplikasi            enable row level security;
alter table public.pengguna_peran               enable row level security;
alter table public.sesi_pengguna                enable row level security;
alter table public.audit_trail                  enable row level security;
alter table public.pengaturan_sistem            enable row level security;

-- Cabut seluruh hak peran klien (anon/authenticated); server memakai service_role
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select, insert, update, delete on all tables    in schema public to service_role;
grant usage, select                  on all sequences in schema public to service_role;

-- Objek yang dibuat kemudian juga tidak otomatis terbuka untuk klien
alter default privileges in schema public revoke all on tables    from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
