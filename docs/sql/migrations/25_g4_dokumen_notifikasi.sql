-- =============================================================================
-- 25_g4_dokumen_notifikasi.sql
-- SANTAN — G4
-- PR : PR-106 (Dokumen & Template), PR-107 (Notifikasi perlu tindakan)
-- BR : F-14, F-19, BR-802, BR-808, BR-104, BR-105
-- =============================================================================

create table public.dokumen (
  id              uuid primary key default gen_random_uuid(),
  judul           text not null,
  kategori        public.kategori_dokumen not null,
  untuk           public.untuk_dokumen not null default 'SEMUA',
  link            text not null,
  jenis           text,
  keterangan      text,
  tampil_di_form  boolean not null default false,
  aktif           boolean not null default true,
  dibuat_oleh     text not null,
  dibuat_pada     timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now(),
  constraint dokumen_judul_cek check (length(btrim(judul)) between 1 and 255),
  constraint dokumen_link_cek check (length(btrim(link)) between 1 and 2000)
);

comment on table public.dokumen is
  'Dokumen & template (F-14): kategori Materi/Template/Panduan/Referensi Project, hak lihat per peran (SEMUA/KARYAWAN/PIC/KOMITE), tampil_di_form untuk Form Ideation.';

create index dokumen_untuk_idx on public.dokumen (untuk, aktif);
create index dokumen_kategori_idx on public.dokumen (kategori, aktif);

create trigger trg_dokumen_diperbarui
  before update on public.dokumen
  for each row
  execute function public.set_diperbarui_pada();

create table public.notifikasi (
  id                uuid primary key default gen_random_uuid(),
  jenis             public.jenis_perlu_tindakan not null,
  ide_id            uuid references public.ide(id) on delete cascade,
  untuk_peran       public.peran_aplikasi,
  untuk_id_karyawan text,
  pesan             text not null,
  dibuat_pada       timestamptz not null default now(),
  dibaca_pada       timestamptz,
  constraint notifikasi_isi_cek check (length(btrim(pesan)) between 1 and 500),
  constraint notifikasi_penerima_cek check (
    untuk_peran is not null or untuk_id_karyawan is not null
  )
);

comment on table public.notifikasi is
  'Notifikasi "perlu tindakan" (BR-802, PR-107): presentasi charter perlu dijadwalkan, penilaian akhir perlu dijadwalkan, proyek di antrean, laporan belum dikirim, verifikasi menunggu.';

create index notifikasi_penerima_idx on public.notifikasi (untuk_peran, untuk_id_karyawan, dibuat_pada desc);
create index notifikasi_ide_idx on public.notifikasi (ide_id, jenis);
create index notifikasi_belum_dibaca_idx on public.notifikasi (dibuat_pada desc) where dibaca_pada is null;
