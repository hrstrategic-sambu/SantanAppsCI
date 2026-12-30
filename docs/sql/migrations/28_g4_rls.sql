-- =============================================================================
-- 28_g4_rls.sql
-- SANTAN — G4
-- PR : PR-102, PR-103, PR-104 · BR-106, BR-809, NFR-03
-- RLS aktif + default deny untuk 6 tabel G4; server memakai service_role.
-- =============================================================================

alter table public.standar_poin      enable row level security;
alter table public.katalog_hadiah    enable row level security;
alter table public.dokumen           enable row level security;
alter table public.notifikasi        enable row level security;
alter table public.buku_poin         enable row level security;
alter table public.penukaran_hadiah  enable row level security;

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select, insert, update, delete on all tables    in schema public to service_role;
grant usage, select                  on all sequences in schema public to service_role;
grant select                         on public.v_saldo_poin to service_role;
