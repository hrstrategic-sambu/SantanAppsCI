-- =============================================================================
-- verify_g5.sql — verifikasi Gelombang G5 setelah migrasi 29..32
-- Read-only; dijalankan lewat MCP execute_sql atau SQL Editor.
-- =============================================================================
select json_build_object(
  'tabel_public', (
    select count(*) from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE'),
  'tabel_g5', (
    select json_agg(table_name order by table_name) from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE'
       and table_name in ('rekap_proses','rekap_baris','ekspor_log',
                          'kirim_pojs_batch','kirim_pojs_baris')),
  'tabel_rls_aktif', (
    select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity),
  'jumlah_policy', (
    select count(*) from pg_policies where schemaname = 'public'),
  'jumlah_fk', (
    select count(*) from information_schema.table_constraints
     where table_schema = 'public' and constraint_type = 'FOREIGN KEY'),
  'unique_index_g5', (
    select json_agg(indexname order by indexname) from pg_indexes
     where schemaname = 'public'
       and indexname in ('rekap_proses_final_uidx','rekap_baris_unik','kirim_pojs_batch_unik','kirim_pojs_baris_unik')),
  'kolom_generated', (
    select json_agg(json_build_object('tabel', table_name, 'kolom', column_name) order by column_name)
      from information_schema.columns
     where table_schema = 'public' and is_generated = 'ALWAYS'),
  'enum_public', (
    select count(*) from pg_type t join pg_namespace n on n.oid = t.typnamespace
     where n.nspname = 'public' and t.typtype = 'e'),
  'trigger_public', (
    select count(*) from pg_trigger tg
      join pg_class c on c.oid = tg.tgrelid
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and not tg.tgisinternal),
  'hak_anon_tabel', (
    select count(*) from information_schema.role_table_grants
     where table_schema = 'public' and grantee = 'anon'),
  'hak_service_role_tabel', (
    select count(*) from information_schema.role_table_grants
     where table_schema = 'public' and grantee = 'service_role')
) as ringkasan;
