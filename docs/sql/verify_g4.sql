-- =============================================================================
-- verify_g4.sql — verifikasi Gelombang G4 setelah migrasi 23..28
-- Read-only; dijalankan lewat MCP execute_sql atau SQL Editor.
-- =============================================================================
select json_build_object(
  'tabel_public', (
    select count(*) from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE'),
  'view_public', (
    select json_agg(table_name order by table_name) from information_schema.views
     where table_schema = 'public'),
  'tabel_g4', (
    select json_agg(table_name order by table_name) from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE'
       and table_name in ('standar_poin','katalog_hadiah','dokumen','notifikasi',
                          'buku_poin','penukaran_hadiah')),
  'tabel_rls_aktif', (
    select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity),
  'jumlah_policy', (
    select count(*) from pg_policies where schemaname = 'public'),
  'jumlah_fk', (
    select count(*) from information_schema.table_constraints
     where table_schema = 'public' and constraint_type = 'FOREIGN KEY'),
  'standar_poin', (
    select json_agg(json_build_object('kunci', kunci, 'nilai', nilai) order by kunci)
      from public.standar_poin),
  'trigger_public', (
    select count(*) from pg_trigger tg
      join pg_class c on c.oid = tg.tgrelid
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and not tg.tgisinternal),
  'trigger_g4', (
    select json_agg(tg.tgname order by tg.tgname) from pg_trigger tg
      join pg_class c on c.oid = tg.tgrelid
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and not tg.tgisinternal
       and (tg.tgname like '%buku_poin%' or tg.tgname like '%standar_poin%'
            or tg.tgname like '%katalog_hadiah%' or tg.tgname like '%dokumen%')),
  'enum_public', (
    select count(*) from pg_type t join pg_namespace n on n.oid = t.typnamespace
     where n.nspname = 'public' and t.typtype = 'e'),
  'hak_anon_tabel', (
    select count(*) from information_schema.role_table_grants
     where table_schema = 'public' and grantee = 'anon'),
  'hak_service_role_tabel', (
    select count(*) from information_schema.role_table_grants
     where table_schema = 'public' and grantee = 'service_role')
) as ringkasan;
