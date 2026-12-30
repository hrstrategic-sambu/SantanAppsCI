-- =============================================================================
-- verify_g2.sql — verifikasi Gelombang G2 setelah migrasi 09..14
-- Read-only; dijalankan lewat MCP execute_sql atau SQL Editor.
-- =============================================================================
select json_build_object(
  'tabel_public', (
    select count(*) from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE'),
  'tabel_g2', (
    select json_agg(table_name order by table_name) from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE'
       and table_name like any (array['%kriteria%','ide%'])),
  'tabel_rls_aktif', (
    select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity),
  'jumlah_policy', (
    select count(*) from pg_policies where schemaname = 'public'),
  'jumlah_fk', (
    select count(*) from information_schema.table_constraints
     where table_schema = 'public' and constraint_type = 'FOREIGN KEY'),
  'kriteria_gugur', (
    select json_agg(json_build_object('kode', kode, 'aktif', aktif) order by urutan)
      from public.master_kriteria_gugur),
  'kriteria_skor', (
    select json_agg(json_build_object('kode', kode, 'bobot', bobot) order by urutan)
      from public.master_kriteria_skor),
  'enum_g2', (
    select json_agg(t.typname order by t.typname)
      from pg_type t join pg_namespace n on n.oid = t.typnamespace
     where n.nspname = 'public' and t.typtype = 'e'),
  'trigger_g2', (
    select json_agg(tg.tgname order by tg.tgname)
      from pg_trigger tg
      join pg_class c on c.oid = tg.tgrelid
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and not tg.tgisinternal
       and (tg.tgname like '%riwayat%' or tg.tgname like '%tim%' or tg.tgname like '%ide%')),
  'fungsi_public', (
    select json_agg(p.proname order by p.proname)
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prokind = 'f'),
  'hak_anon_tabel', (
    select count(*) from information_schema.role_table_grants
     where table_schema = 'public' and grantee = 'anon'),
  'hak_service_role_tabel', (
    select count(*) from information_schema.role_table_grants
     where table_schema = 'public' and grantee = 'service_role')
) as ringkasan;
