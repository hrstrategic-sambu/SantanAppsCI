-- =============================================================================
-- verify_g1.sql — verifikasi Gelombang G1 setelah migrasi 00..08
-- Jalankan lewat MCP execute_sql atau SQL Editor (read-only).
-- =============================================================================
select json_build_object(
  'tabel_public', (
    select count(*) from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE'),
  'tabel_rls_aktif', (
    select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity),
  'jumlah_policy', (
    select count(*) from pg_policies where schemaname = 'public'),
  'jumlah_fk', (
    select count(*) from information_schema.table_constraints
     where table_schema = 'public' and constraint_type = 'FOREIGN KEY'),
  'kpi_baris', (select count(*) from public.master_kpi),
  'kpi_bobot_per_peran', (
    select json_agg(x) from (
      select peran::text as peran, sum(bobot) as total_bobot, count(*) as jml
        from public.master_kpi group by peran order by peran) x),
  'kpi_tanpa_cap', (
    select json_agg(kode order by urutan) from public.master_kpi where ber_cap = false),
  'pengaturan_baris', (select count(*) from public.pengaturan_sistem),
  'enum_public', (
    select json_agg(t.typname order by t.typname)
      from pg_type t join pg_namespace n on n.oid = t.typnamespace
     where n.nspname = 'public' and t.typtype = 'e'),
  'trigger_public', (
    select json_agg(tg.tgname order by tg.tgname)
      from pg_trigger tg
      join pg_class c on c.oid = tg.tgrelid
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and not tg.tgisinternal),
  'fungsi_public', (
    select json_agg(p.proname order by p.proname)
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prokind = 'f'),
  'bucket', (
    select json_agg(json_build_object('id', id, 'public', public, 'limit', file_size_limit))
      from storage.buckets where id = 'santan-lampiran'),
  'hak_anon_tabel', (
    select count(*) from information_schema.role_table_grants
     where table_schema = 'public' and grantee = 'anon'),
  'hak_service_role_tabel', (
    select count(*) from information_schema.role_table_grants
     where table_schema = 'public' and grantee = 'service_role')
) as ringkasan;
