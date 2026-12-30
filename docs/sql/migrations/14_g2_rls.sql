-- =============================================================================
-- 14_g2_rls.sql
-- SANTAN — G2 (Ideation & Implementasi)
-- PR : PR-102, PR-103, PR-104 · BR-106, BR-809, NFR-03
-- RLS aktif + default deny untuk 12 tabel G2; server memakai service_role.
-- =============================================================================

alter table public.master_kriteria_gugur  enable row level security;
alter table public.master_kriteria_skor   enable row level security;
alter table public.ide_nomor_urut         enable row level security;
alter table public.ide                    enable row level security;
alter table public.ide_target             enable row level security;
alter table public.ide_draft              enable row level security;
alter table public.ide_dokumentasi        enable row level security;
alter table public.ide_penilaian          enable row level security;
alter table public.ide_penilaian_gate     enable row level security;
alter table public.ide_riwayat_status     enable row level security;
alter table public.ide_tim                enable row level security;
alter table public.ide_lessons_learned    enable row level security;

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select, insert, update, delete on all tables    in schema public to service_role;
grant usage, select                  on all sequences in schema public to service_role;
