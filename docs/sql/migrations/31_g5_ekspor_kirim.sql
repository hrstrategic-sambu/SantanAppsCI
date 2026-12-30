-- =============================================================================
-- 31_g5_ekspor_kirim.sql
-- SANTAN — G5 (Log Ekspor 16 kolom + Kirim Otomatis POJS)
-- PR : PR-802 (ekspor 16 kolom), PR-803 (kirim otomatis, Go-Live)
-- BR : BR-707 (16 kolom), BR-708 (parser POJS), BR-711 (mode manual), BR-712 (idempotensi, batch per Unit Usaha),
--      BR-713 (status verifikasi POJS), BR-803 (audit)
-- =============================================================================

create table public.ekspor_log (
  id           uuid primary key default gen_random_uuid(),
  rekap_id     uuid references public.rekap_proses(id) on delete set null,
  tahun_siklus smallint not null,
  mode         public.mode_ekspor not null,
  nama_berkas  text,
  jumlah_baris integer not null default 0,
  checksum     text,
  filter       jsonb,
  oleh         text not null,
  pada         timestamptz not null default now(),
  catatan      text,
  constraint ekspor_log_tahun_cek check (tahun_siklus between 2020 and 2100),
  constraint ekspor_log_jumlah_cek check (jumlah_baris >= 0)
);

comment on table public.ekspor_log is
  'Log setiap ekspor 16 kolom / kirim (BR-711, FR-REK-006): pelaku, waktu, tahun siklus, jumlah baris, filter unit/divisi/departemen.';

create index ekspor_log_tahun_idx on public.ekspor_log (tahun_siklus, pada desc);

create table public.kirim_pojs_batch (
  id                     uuid primary key default gen_random_uuid(),
  tahun_siklus           smallint not null,
  unit_usaha             text not null,
  versi                  integer not null default 1,
  checksum               text not null,
  status                 public.status_kirim_pojs not null default 'BELUM_DIKIRIM',
  jumlah_baris           integer not null default 0,
  percobaan              integer not null default 0,
  dikirim_oleh           text,
  dikirim_pada           timestamptz,
  status_diperbarui_oleh text,
  status_diperbarui_pada timestamptz,
  catatan                text,
  constraint kirim_pojs_batch_unik unique (tahun_siklus, unit_usaha, versi),
  constraint kirim_pojs_batch_versi_cek check (versi >= 1),
  constraint kirim_pojs_batch_tahun_cek check (tahun_siklus between 2020 and 2100),
  constraint kirim_pojs_batch_checksum_cek check (length(btrim(checksum)) between 1 and 128),
  constraint kirim_pojs_batch_jumlah_cek check (jumlah_baris >= 0 and percobaan >= 0),
  constraint kirim_pojs_batch_kirim_cek check (
    status = 'BELUM_DIKIRIM' or (dikirim_oleh is not null and dikirim_pada is not null)
  ),
  constraint kirim_pojs_batch_status_cek check (
    status = 'BELUM_DIKIRIM'
    or (status_diperbarui_oleh is not null and status_diperbarui_pada is not null)
  )
);

comment on table public.kirim_pojs_batch is
  'Batch kirim ke POJS per Unit Usaha (BR-712). Kunci idempotensi = (tahun_siklus, unit_usaha, versi) sehingga kirim ulang versi sama tidak menambah baris.';
comment on column public.kirim_pojs_batch.percobaan is
  'Jumlah percobaan kirim (retry dengan backoff) — BR-712 poin 4';

create index kirim_pojs_batch_status_idx on public.kirim_pojs_batch (status, tahun_siklus);
create index kirim_pojs_batch_unit_idx   on public.kirim_pojs_batch (unit_usaha, tahun_siklus);

create table public.kirim_pojs_baris (
  id             uuid primary key default gen_random_uuid(),
  batch_id       uuid not null references public.kirim_pojs_batch(id) on delete cascade,
  rekap_baris_id uuid references public.rekap_baris(id) on delete set null,
  urutan         integer not null,
  nik            text not null,
  nama           text not null,
  kode_kpi       text not null,
  nilai          numeric(12,4),
  bobot          numeric(6,4) not null,
  target         numeric(12,4) not null,
  score          numeric(8,4) not null default 0,
  data_pendukung text,
  constraint kirim_pojs_baris_unik unique (batch_id, nik, kode_kpi),
  constraint kirim_pojs_baris_urutan_cek check (urutan >= 1),
  constraint kirim_pojs_baris_target_cek check (target > 0),
  constraint kirim_pojs_baris_score_cek check (score >= 0 and score <= 10)
);

comment on table public.kirim_pojs_baris is
  'Isi payload batch POJS (16 kolom tanpa kolom internal; BR-705/BR-707). Final Score & Total Nilai dihitung POJS.';

create index kirim_pojs_baris_batch_idx on public.kirim_pojs_baris (batch_id, urutan);
