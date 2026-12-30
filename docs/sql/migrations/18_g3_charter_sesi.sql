-- =============================================================================
-- 18_g3_charter_sesi.sql
-- SANTAN — G3 (Project Charter, Sesi Panelis, Nilai Panelis)
-- PR : PR-501, PR-503
-- BR : BR-401, BR-402, BR-407, BR-409
-- =============================================================================

create table public.charter (
  id              uuid primary key default gen_random_uuid(),
  ide_id          uuid not null references public.ide(id) on delete cascade,
  business_case   text not null,
  peluang_masalah text not null,
  goal_statement  text not null,
  project_scope   text not null,
  target_selesai  date not null,
  target_mulai    date,
  milestone       text,
  link_presentasi text,
  versi           integer not null default 1,
  dibuat_oleh     text not null,
  dibuat_pada     timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now(),
  constraint charter_ide_unik unique (ide_id),
  constraint charter_isi_cek check (
    length(btrim(business_case)) > 0 and length(btrim(peluang_masalah)) > 0
    and length(btrim(goal_statement)) > 0 and length(btrim(project_scope)) > 0
  ),
  constraint charter_tanggal_cek check (
    target_mulai is null or target_selesai >= target_mulai
  )
);

comment on table public.charter is
  'Project Charter (BR-401, BR-402): wajib untuk QCC/QCP, tidak wajib SS. Satu baris per ide; versi naik saat revisi.';

create trigger trg_charter_diperbarui
  before update on public.charter
  for each row
  execute function public.set_diperbarui_pada();

create table public.sesi_penilaian (
  id               uuid primary key default gen_random_uuid(),
  ide_id           uuid not null references public.ide(id) on delete cascade,
  jenis            public.jenis_sesi not null,
  tanggal          date not null,
  jam              time,
  lokasi           text,
  token            text not null,
  status           public.status_sesi not null default 'TERJADWAL',
  dijadwalkan_oleh text not null,
  dijadwalkan_pada timestamptz not null default now(),
  dibuka_pada      timestamptz,
  ditutup_pada     timestamptz,
  constraint sesi_penilaian_token_unik unique (token),
  constraint sesi_penilaian_token_isi check (length(btrim(token)) between 8 and 128),
  constraint sesi_penilaian_status_cek check (
    (status = 'TERJADWAL' and dibuka_pada is null and ditutup_pada is null)
    or (status = 'DIBUKA' and dibuka_pada is not null and ditutup_pada is null)
    or (status = 'DITUTUP' and dibuka_pada is not null and ditutup_pada is not null)
  )
);

comment on table public.sesi_penilaian is
  'Sesi presentasi charter / penilaian akhir bertoken (BR-407): TERJADWAL -> DIBUKA -> DITUTUP.';

create index sesi_penilaian_ide_idx    on public.sesi_penilaian (ide_id, jenis, tanggal desc);
create index sesi_penilaian_status_idx on public.sesi_penilaian (status);

create table public.sesi_panelis (
  id                uuid primary key default gen_random_uuid(),
  sesi_id           uuid not null references public.sesi_penilaian(id) on delete cascade,
  nik               text not null references public.master_karyawan(id_karyawan)
                      on update cascade on delete restrict,
  nama              text not null,
  urutan            smallint,
  hadir             boolean not null default false,
  tanda_tangan_path text,
  constraint sesi_panelis_unik unique (sesi_id, nik)
);

comment on table public.sesi_panelis is
  'Panelis per sesi + kehadiran & tanda tangan (BR-407, BR-410).';

create index sesi_panelis_nik_idx on public.sesi_panelis (nik);

create table public.nilai_panelis (
  id              uuid primary key default gen_random_uuid(),
  sesi_id         uuid not null references public.sesi_penilaian(id) on delete cascade,
  sesi_panelis_id uuid not null references public.sesi_panelis(id) on delete cascade,
  kriteria_kode   text not null,
  skor            smallint not null,
  nilai           numeric(6,2) not null,
  dikirim_pada    timestamptz not null default now(),
  constraint nilai_panelis_unik unique (sesi_id, sesi_panelis_id, kriteria_kode),
  constraint nilai_panelis_skor_cek check (skor between 1 and 5),
  constraint nilai_panelis_nilai_cek check (nilai >= 0 and nilai <= 100)
);

comment on table public.nilai_panelis is
  'Skor panelis per kriteria per sesi (BR-407). kriteria_kode polimorfik: master_kriteria_charter.kode atau master_kriteria_akhir.kode. Pengiriman ulang mengganti baris yang sama.';
