-- =============================================================================
-- 07_storage_bucket.sql
-- SANTAN — G1 Fondasi
-- PR : PR-301 (dokumentasi masalah), PR-506 (berita acara), PR-106 (dokumen)
-- BR : BR-808, BR-301 (maks 5 MB per berkas)
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'santan-lampiran',
  'santan-lampiran',
  false,
  5242880, -- 5 MB (BR-301, BR-808)
  array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;
