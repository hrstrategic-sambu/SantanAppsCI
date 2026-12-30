-- =============================================================================
-- 19_g3_presentasi_berita_acara.sql
-- SANTAN — G3 (Presentasi Charter & Berita Acara)
-- PR : PR-502, PR-506
-- BR : BR-403, BR-404, BR-405, BR-410
-- =============================================================================

create table public.charter_presentasi (
  id                 uuid primary key default gen_random_uuid(),
  ide_id             uuid not null references public.ide(id) on delete cascade,
  sesi_id            uuid references public.sesi_penilaian(id) on delete set null,
  presentasi_ke      smallint not null,
  tanggal_presentasi date,
  total_skor         numeric(5,2),
  status_skor        public.status_skor_charter,
  keputusan          public.keputusan_presentasi,
  catatan            text,
  diputuskan_oleh    text,
  diputuskan_pada    timestamptz,
  dibuat_pada        timestamptz not null default now(),
  diperbarui_pada    timestamptz not null default now(),
  constraint charter_presentasi_unik unique (ide_id, presentasi_ke),
  constraint charter_presentasi_ke_cek check (presentasi_ke between 1 and 20),
  constraint charter_presentasi_skor_cek check (
    total_skor is null or (total_skor >= 0 and total_skor <= 100)
  ),
  constraint charter_presentasi_status_cek check (
    total_skor is null or status_skor is null
    or (status_skor = 'APPROVED_HIGH_POTENTIAL' and total_skor > 85)
    or (status_skor = 'APPROVED_STANDARD' and total_skor >= 70 and total_skor <= 85)
    or (status_skor = 'REVISED' and total_skor >= 50 and total_skor < 70)
    or (status_skor = 'REJECTED_DROP' and total_skor < 50)
  )
);

comment on table public.charter_presentasi is
  'Hasil tiap presentasi charter ke-1, ke-2, ... (BR-405). Keputusan terakhir yang berlaku. status_skor mengikuti ambang BR-404.';

comment on column public.charter_presentasi.total_skor is
  'TOTAL SKOR = jumlah (bobot x skor 1-5 x 20) seluruh pilar, rentang 0-100 (BR-403)';

create trigger trg_charter_presentasi_diperbarui
  before update on public.charter_presentasi
  for each row
  execute function public.set_diperbarui_pada();

create index charter_presentasi_ide_idx on public.charter_presentasi (ide_id, presentasi_ke desc);

create table public.berita_acara (
  id           uuid primary key default gen_random_uuid(),
  sesi_id      uuid not null references public.sesi_penilaian(id) on delete cascade,
  ide_id       uuid not null references public.ide(id) on delete cascade,
  nomor        text not null,
  hasil        text not null,
  path_storage text,
  dibuat_oleh  text not null,
  dibuat_pada  timestamptz not null default now(),
  constraint berita_acara_sesi_unik unique (sesi_id),
  constraint berita_acara_nomor_unik unique (nomor),
  constraint berita_acara_isi_cek check (length(btrim(hasil)) > 0)
);

comment on table public.berita_acara is
  'Berita acara per sesi (BR-410): tim, kriteria, skor panelis, tanda tangan, hasil resmi. path_storage menunjuk berkas di bucket santan-lampiran.';

create index berita_acara_ide_idx on public.berita_acara (ide_id);
