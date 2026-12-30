-- =============================================================================
-- 22_g3_rls.sql
-- SANTAN — G3
-- PR : PR-102, PR-103, PR-104 · BR-106, BR-809, NFR-03
-- RLS aktif + default deny untuk 15 tabel G3; server memakai service_role.
-- =============================================================================

alter table public.master_kriteria_charter  enable row level security;
alter table public.master_kriteria_akhir    enable row level security;
alter table public.pelatihan                enable row level security;
alter table public.pelatihan_peserta        enable row level security;
alter table public.charter                  enable row level security;
alter table public.sesi_penilaian           enable row level security;
alter table public.sesi_panelis             enable row level security;
alter table public.nilai_panelis            enable row level security;
alter table public.charter_presentasi       enable row level security;
alter table public.berita_acara             enable row level security;
alter table public.penilaian_akhir          enable row level security;
alter table public.penilaian_akhir_item     enable row level security;
alter table public.laporan_hasil            enable row level security;
alter table public.saving_komponen          enable row level security;
alter table public.realisasi_target         enable row level security;

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select, insert, update, delete on all tables    in schema public to service_role;
grant usage, select                  on all sequences in schema public to service_role;
