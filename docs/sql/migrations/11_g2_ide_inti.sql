-- =============================================================================
-- 11_g2_ide_inti.sql
-- SANTAN — G2 (Ideation & Implementasi)
-- PR : PR-301 (Form Ideation), PR-302 (draft), PR-401 (papan/status)
-- BR : BR-301, BR-303, BR-309, BR-311, BR-319, BR-206, BR-808
-- =============================================================================

-- Ide (satu baris per ide yang sudah dikirim) --------------------------------
create table public.ide (
  id                    uuid primary key default gen_random_uuid(),
  idea_code             text not null,
  tahun_siklus          smallint not null,
  nik                   text not null references public.master_karyawan(id_karyawan)
                          on update cascade on delete restrict,
  nama_pengusul        text not null,
  unit_usaha            text not null,
  divisi                text not null,
  departemen            text not null,
  judul                 text not null,
  scope_area            text,
  deskripsi_kondisi     text not null,
  dampak_masalah        text not null,
  penyebab_akar_masalah text not null,
  usulan_perbaikan      text not null,
  perkiraan_biaya       numeric(16,2),
  kategori_project      public.kategori_project,
  status                public.status_tindak_lanjut,
  gagal                 boolean not null default false,
  antrean_sejak         timestamptz,
  tgl_mulai             date,
  tgl_selesai           date,
  nama_tim              text,
  dikirim_pada          timestamptz not null default now(),
  dibuat_pada           timestamptz not null default now(),
  diperbarui_pada       timestamptz not null default now(),
  diperbarui_oleh       text,
  constraint ide_idea_code_unik unique (idea_code),
  constraint ide_idea_code_format check (idea_code ~ '^ID-[0-9]{4}-[A-Z0-9]{2,6}-[0-9]{2,}$'),
  constraint ide_tahun_cek check (tahun_siklus between 2020 and 2100),
  constraint ide_biaya_cek check (perkiraan_biaya is null or perkiraan_biaya >= 0),
  constraint ide_tanggal_cek check (
    tgl_selesai is null or tgl_mulai is null or tgl_selesai >= tgl_mulai
  ),
  constraint ide_antrean_cek check (
    (status is null or status <> 'ANTRIAN') or antrean_sejak is not null
  )
);

comment on table public.ide is
  'Ide CI yang dikirim (IDEA CODE unik, BR-303). Nama/divisi/departemen mengikuti master (BR-206).';

create index ide_nik_idx          on public.ide (nik, tahun_siklus);
create index ide_status_idx       on public.ide (status);
create index ide_kategori_idx     on public.ide (kategori_project);
create index ide_cakupan_idx      on public.ide (unit_usaha, divisi, departemen, tahun_siklus);
create index ide_antrean_idx      on public.ide (antrean_sejak) where status = 'ANTRIAN';

create trigger trg_ide_diperbarui
  before update on public.ide
  for each row
  execute function public.set_diperbarui_pada();

-- Target QCDSMPEI per ide (minimal 1 aspek — ditegakkan aplikasi, BR-301) -----
create table public.ide_target (
  id     uuid primary key default gen_random_uuid(),
  ide_id uuid not null references public.ide(id) on delete cascade,
  aspek  public.aspek_qcdsmpei not null,
  target text not null,
  constraint ide_target_unik unique (ide_id, aspek),
  constraint ide_target_isi check (length(btrim(target)) between 1 and 500)
);

-- Draft form ideation (satu draft per NIK, belum ber-IDEA CODE) ---------------
create table public.ide_draft (
  id              uuid primary key default gen_random_uuid(),
  nik             text not null references public.master_karyawan(id_karyawan)
                    on update cascade on delete cascade,
  langkah         smallint not null default 1,
  data            jsonb not null default '{}'::jsonb,
  diperbarui_pada timestamptz not null default now(),
  constraint ide_draft_nik_unik unique (nik),
  constraint ide_draft_langkah_cek check (langkah between 1 and 4)
);

create trigger trg_ide_draft_diperbarui
  before update on public.ide_draft
  for each row
  execute function public.set_diperbarui_pada();

-- Dokumentasi masalah (metadata berkas di bucket santan-lampiran) -------------
create table public.ide_dokumentasi (
  id             uuid primary key default gen_random_uuid(),
  ide_id         uuid not null references public.ide(id) on delete cascade,
  path_storage   text not null,
  nama_berkas    text not null,
  ukuran_byte    integer not null,
  tipe_mime      text not null,
  diunggah_oleh  text not null,
  diunggah_pada  timestamptz not null default now(),
  constraint ide_dokumentasi_path_unik unique (path_storage),
  constraint ide_dokumentasi_ukuran_cek check (ukuran_byte > 0 and ukuran_byte <= 5242880),
  constraint ide_dokumentasi_tipe_cek check (
    tipe_mime in ('image/png', 'image/jpeg', 'image/webp', 'application/pdf')
  )
);

create index ide_dokumentasi_ide_idx on public.ide_dokumentasi (ide_id);
