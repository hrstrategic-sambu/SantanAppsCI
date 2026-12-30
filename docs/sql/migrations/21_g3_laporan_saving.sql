-- =============================================================================
-- 21_g3_laporan_saving.sql
-- SANTAN — G3 (Laporan Hasil, Komponen Saving, Realisasi Target)
-- PR : PR-601, PR-602
-- BR : BR-501..BR-507
-- =============================================================================

create table public.laporan_hasil (
  id                   uuid primary key default gen_random_uuid(),
  ide_id               uuid not null references public.ide(id) on delete cascade,
  status               public.status_laporan not null default 'DRAF',
  nomor_sop            text,
  tanpa_saving         boolean not null default false,
  biaya_implementasi   numeric(16,2) not null default 0,
  biaya_rutin_tahun1   numeric(16,2) not null default 0,
  gross_klaim          numeric(16,2),
  net_klaim            numeric(16,2),
  gross_terverifikasi  numeric(16,2),
  net_terverifikasi    numeric(16,2),
  jenis_saving         public.jenis_saving_total,
  dikirim_oleh         text,
  dikirim_pada         timestamptz,
  diverifikasi_oleh    text,
  diverifikasi_pada    timestamptz,
  catatan_verifikasi   text,
  dibuat_pada          timestamptz not null default now(),
  diperbarui_pada      timestamptz not null default now(),
  constraint laporan_hasil_ide_unik unique (ide_id),
  constraint laporan_hasil_biaya_cek check (
    biaya_implementasi >= 0 and biaya_rutin_tahun1 >= 0
  ),
  constraint laporan_hasil_kirim_cek check (
    status = 'DRAF' or (nomor_sop is not null and length(btrim(nomor_sop)) > 0)
  ),
  constraint laporan_hasil_verif_cek check (
    status in ('DRAF', 'DIKIRIM')
    or (diverifikasi_oleh is not null and diverifikasi_pada is not null)
  ),
  constraint laporan_hasil_koreksi_cek check (
    status <> 'KOREKSI'
    or (catatan_verifikasi is not null and length(btrim(catatan_verifikasi)) > 0)
  ),
  constraint laporan_hasil_net_cek check (
    net_klaim is null or (gross_klaim is not null and net_klaim = gross_klaim - biaya_implementasi - biaya_rutin_tahun1)
  ),
  constraint laporan_hasil_net_verif_cek check (
    net_terverifikasi is null
    or (gross_terverifikasi is not null and net_terverifikasi = gross_terverifikasi - biaya_implementasi - biaya_rutin_tahun1)
  )
);

comment on table public.laporan_hasil is
  'Laporan hasil & saving (BR-501..BR-507). status: DRAF -> DIKIRIM -> TERVERIFIKASI | KOREKSI. DIKIRIM tidak dapat diubah tim; TERVERIFIKASI terkunci.';
comment on column public.laporan_hasil.net_klaim is
  'Net Klaim = Gross Klaim - Biaya Implementasi - Biaya Rutin (tahun 1) — BR-504, ditegakkan constraint';

create trigger trg_laporan_hasil_diperbarui
  before update on public.laporan_hasil
  for each row
  execute function public.set_diperbarui_pada();

create table public.saving_komponen (
  id                 uuid primary key default gen_random_uuid(),
  laporan_id         uuid not null references public.laporan_hasil(id) on delete cascade,
  no                 smallint not null,
  komponen           text not null,
  dasar_perhitungan  text not null,
  link_data          text,
  klaim              numeric(16,2) not null default 0,
  nilai_terverifikasi numeric(16,2),
  jenis              public.jenis_saving_komponen,
  constraint saving_komponen_unik unique (laporan_id, no),
  constraint saving_komponen_no_cek check (no between 1 and 99),
  constraint saving_komponen_klaim_cek check (klaim >= 0),
  constraint saving_komponen_verif_cek check (
    nilai_terverifikasi is null or nilai_terverifikasi >= 0
  ),
  constraint saving_komponen_isi_cek check (
    length(btrim(komponen)) > 0 and length(btrim(dasar_perhitungan)) > 0
  ),
  constraint saving_komponen_jenis_cek check (
    nilai_terverifikasi is null or jenis is not null
  )
);

comment on table public.saving_komponen is
  'Komponen saving per laporan (BR-503, BR-505): klaim, nilai terverifikasi, jenis HARD/SOFT.';

create index saving_komponen_laporan_idx on public.saving_komponen (laporan_id, no);

create table public.realisasi_target (
  id         uuid primary key default gen_random_uuid(),
  laporan_id uuid not null references public.laporan_hasil(id) on delete cascade,
  aspek      public.aspek_qcdsmpei not null,
  target     text,
  sebelum    text,
  sesudah    text,
  capaian    public.capaian_target not null,
  constraint realisasi_target_unik unique (laporan_id, aspek),
  constraint realisasi_target_sebelum_cek check (
    sebelum is null or length(btrim(sebelum)) > 0
  ),
  constraint realisasi_target_sesudah_cek check (
    sesudah is null or length(btrim(sesudah)) > 0
  )
);

comment on table public.realisasi_target is
  'Realisasi target QCDSMPEI per laporan (BR-503): sebelum, sesudah, capaian TERCAPAI/SEBAGIAN/BELUM.';

create index realisasi_target_laporan_idx on public.realisasi_target (laporan_id);
