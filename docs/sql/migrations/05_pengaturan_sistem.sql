-- =============================================================================
-- 05_pengaturan_sistem.sql
-- SANTAN — G1 Fondasi
-- PR : PR-105 (Pengaturan & Pengingat)
-- BR : BR-801 (SLA), BR-606 (kuota ide), BR-306 (ambang), BR-706 + D-09 (siklus), NFR-09
-- Isi: tabel parameter sistem (data konfigurasi, bukan konstanta kode) + nilai default BRD.
-- =============================================================================

create table public.pengaturan_sistem (
  kunci           text primary key,
  nilai           jsonb not null,
  keterangan      text,
  diperbarui_pada timestamptz not null default now(),
  diperbarui_oleh text,
  constraint pengaturan_sistem_kunci_format check (kunci ~ '^[a-z0-9]+(\.[a-z0-9_]+)+$')
);

comment on table public.pengaturan_sistem is
  'Parameter sistem terkelola (NFR-09). Diubah Administrator/Komite melalui PR-105; setiap perubahan masuk audit_trail.';

create trigger trg_pengaturan_sistem_diperbarui
  before update on public.pengaturan_sistem
  for each row
  execute function public.set_diperbarui_pada();

-- Nilai default sesuai BRD (dapat diubah Komite/Administrator melalui PR-105)
insert into public.pengaturan_sistem (kunci, nilai, keterangan) values
  ('sla.ide_belum_dinilai_hari',      '7'::jsonb,  'BR-801: ide belum dinilai > 7 hari memicu pengingat'),
  ('sla.antrean_hari',                '30'::jsonb, 'BR-801: proyek di antrean > 30 hari memicu pengingat'),
  ('sla.laporan_belum_dikirim_hari',  '7'::jsonb,  'BR-801: laporan hasil belum dikirim > 7 hari sejak nilai akhir'),
  ('sla.verifikasi_menunggu_hari',    '0'::jsonb,  'BR-801: verifikasi menunggu langsung muncul'),
  ('aging.antrean_perlu_dibahas_bulan', '3'::jsonb, 'BR-317: antrean > 3 bulan ditandai perlu dibahas'),
  ('aging.antrean_wajib_diputuskan_bulan', '6'::jsonb, 'BR-317: antrean > 6 bulan wajib diputuskan'),
  ('poin.kuota_ide_per_orang_per_tahun', '5'::jsonb, 'BR-606: maksimum ide berpoin per orang per tahun; 0 = tanpa batas'),
  ('ideation.ambang_direkomendasikan', '80'::jsonb, 'BR-306: NILAI >= 80 -> DIREKOMENDASIKAN'),
  ('ideation.ambang_perlu_revisi',     '65'::jsonb, 'BR-306: 65 <= NILAI < 80 -> PERLU REVISI / PEMATANGAN IDE'),
  ('ideation.ambang_masuk_antrean',    '65'::jsonb, 'BR-309: NILAI >= 65 otomatis ANTRIAN'),
  ('siklus.awal_bulan',                '1'::jsonb,  'D-09: siklus dimulai 1 Januari'),
  ('siklus.cutoff_bulan',              '11'::jsonb, 'D-09 / BR-706: capaian dihitung s.d. 30 November'),
  ('lampiran.maks_ukuran_mb',          '5'::jsonb,  'BR-301 / BR-808: dokumentasi masalah maksimum 5 MB per berkas')
on conflict (kunci) do nothing;
