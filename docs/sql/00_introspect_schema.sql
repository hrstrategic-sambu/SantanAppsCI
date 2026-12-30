-- =============================================================================
-- 00_introspect_schema.sql
-- Proyek   : SANTAN — Aplikasi Continuous Improvement (rebuild E-SANTAN)
-- Supabase : project_ref = vwccjyjsrbtdvfnnxurn  (lihat BRD_SANTAN_ID.md baris 14)
-- Tujuan   : inventaris skema `public` sebelum menyusun FRD_SANTAN_ID.md
--            (Tahap 0, BRD Bagian 13). Dipakai untuk memetakan tabel yang SUDAH
--            ada terhadap modul F-01..F-19 dan Lampiran A/B/C BRD.
-- Cara pakai: Supabase Dashboard -> SQL Editor -> tempel seluruh berkas -> Run.
--            Jalankan sebagai pemilik project (SQL Editor = service role).
--            Semua kueri bersifat READ-ONLY (tidak mengubah data/skema).
--            Salin hasil semua result set ke chat untuk dianalisis.
-- Catatan  : `estimasi_baris` = pg_class.reltuples, bisa -1 bila tabel belum
--            pernah di-ANALYZE (bukan jumlah baris pasti).
-- =============================================================================

-- 1) Ekstensi terpasang (pgcrypto / uuid-ossp / pg_trgm / dll.)
select extname, extversion
from pg_extension
order by extname;

-- 2) Tabel di skema `public` + jumlah kolom + estimasi baris
select n.nspname                                                as skema,
       c.relname                                                as tabel,
       count(a.attname) filter (where a.attnum > 0
                                  and not a.attisdropped)       as jumlah_kolom,
       c.reltuples::bigint                                      as estimasi_baris
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join pg_attribute a on a.attrelid = c.oid
where n.nspname = 'public'
  and c.relkind in ('r', 'p')          -- tabel biasa & tabel partisi
group by n.nspname, c.relname, c.reltuples
order by c.relname;

-- 3) Status RLS + jumlah policy per tabel (BR-106, BR-809, NFR-03)
select c.relname                as tabel,
       c.relrowsecurity         as rls_aktif,
       c.relforcerowsecurity    as rls_paksa,
       count(p.policyname)      as jumlah_policy
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join pg_policies p
       on p.schemaname = n.nspname
      and p.tablename  = c.relname
where n.nspname = 'public'
  and c.relkind = 'r'
group by c.relname, c.relrowsecurity, c.relforcerowsecurity
order by c.relname;

-- 4) Daftar kolom lengkap (tipe, nullable, default)
select table_name,
       ordinal_position,
       column_name,
       data_type,
       character_maximum_length as max_panjang,
       numeric_precision       as presisi_numerik,
       numeric_scale           as skala_numerik,
       is_nullable,
       column_default
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;

-- 5) Constraint: primary key, unique, foreign key
select tc.table_name
       , tc.constraint_type
       , tc.constraint_name
       , string_agg(kcu.column_name, ', ' order by kcu.ordinal_position) as kolom
       , max(ccu.table_name) as referensi_tabel
from information_schema.table_constraints tc
left join information_schema.key_column_usage kcu
       on kcu.constraint_name = tc.constraint_name
      and kcu.table_schema    = tc.table_schema
left join information_schema.constraint_column_usage ccu
       on ccu.constraint_name = tc.constraint_name
      and ccu.table_schema    = tc.table_schema
where tc.table_schema = 'public'
group by tc.table_name, tc.constraint_type, tc.constraint_name
order by tc.table_name, tc.constraint_type;

-- 6) Index (termasuk index unik untuk kunci IDEA CODE / NIK — BR-303, BR-204)
select tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
order by tablename, indexname;

-- 7) Enum di skema `public` (mis. status tindak lanjut BR-311, tahap poin BR-602)
select t.typname                                    as enum,
       string_agg(e.enumlabel, ' | ' order by e.enumsortorder) as nilai
from pg_type t
join pg_enum e on e.enumtypid = t.oid
join pg_namespace n on n.oid = t.typnamespace
where n.nspname = 'public'
group by t.typname
order by t.typname;

-- 8) Fungsi & RPC di skema `public` (mis. generator rekap BR-701, koreksi poin BR-611)
select p.proname                                        as fungsi,
       pg_get_function_identity_arguments(p.oid)        as argumen,
       pg_get_function_result(p.oid)                    as hasil,
       p.prosecdef                                      as security_definer
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.prokind in ('f', 'p')
order by p.proname;

-- 9) Trigger (audit trail BR-803, integritas Buku Poin append-only BR-601)
select event_object_table as tabel,
       trigger_name,
       action_timing,
       event_manipulation
from information_schema.triggers
where trigger_schema = 'public'
order by event_object_table, trigger_name;

-- 10) View / materialized view di skema `public`
select table_name as view_name, 'view' as jenis
from information_schema.views
where table_schema = 'public'
union all
select matviewname, 'materialized view'
from pg_matviews
where schemaname = 'public'
order by 2, 1;

-- 11) Objek yang namanya mengindikasikan tema SANTAN / POJS
--     (kata kunci dari BRD: ideation, ide, penilaian, charter, panelis, poin,
--      hadiah, saving, karyawan, kpi, project, rsup)
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name ~* '(santan|ideation|ide|penilaian|charter|panel|poin|hadiah|saving|karyawan|kpi|project|rsup|audit)'
order by table_name;

-- 12) Bucket Supabase Storage (dokumentasi masalah maks 5 MB — BR-301, BR-808)
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
order by name;
