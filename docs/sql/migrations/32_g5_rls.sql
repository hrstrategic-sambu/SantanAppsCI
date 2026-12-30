-- =============================================================================
-- 32_g5_rls.sql
-- SANTAN — G5
-- PR : PR-102, PR-103, PR-104 · BR-106, BR-809, NFR-03
-- RLS aktif + default deny untuk 5 tabel G5; server memakai service_role.
-- =============================================================================

alter table public.rekap_proses       enable row level security;
alter table public.rekap_baris        enable row level security;
alter table public.ekspor_log         enable row level security;
alter table public.kirim_pojs_batch   enable row level security;
alter table public.kirim_pojs_baris   enable row level security;

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select, insert, update, delete on all tables    in schema public to service_role;
grant usage, select                  on all sequences in schema public to service_role;
grant select                         on public.v_saldo_poin to service_role;
