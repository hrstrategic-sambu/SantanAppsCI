-- =============================================================================
-- 13_g2_implementasi.sql
-- SANTAN — G2 (Implementasi / Tindak Lanjut)
-- PR : PR-401, PR-402, PR-404
-- BR : BR-311..BR-319 (status, kendala, lesson learned, tim)
-- =============================================================================

-- Riwayat perubahan status tindak lanjut (append-only, BR-318) ----------------
create table public.ide_riwayat_status (
  id       bigserial primary key,
  ide_id   uuid not null references public.ide(id) on delete cascade,
  tanggal  timestamptz not null default now(),
  dari     public.status_tindak_lanjut,
  ke       public.status_tindak_lanjut not null,
  catatan  text,
  oleh_id  text,
  oleh_nama text,
  kendala  public.kendala_tunda,
  constraint ide_riwayat_status_kendala_cek check (
    (ke <> 'DITUNDA') or (kendala is not null)
  ),
  constraint ide_riwayat_status_catatan_cek check (
    (dari is distinct from ke) and (catatan is not null and length(btrim(catatan)) > 0)
    or (dari is not distinct from ke)
  )
);

comment on table public.ide_riwayat_status is
  'Riwayat status tindak lanjut (BR-318). DITUNDA wajib kendala (BR-313). Append-only.';

create index ide_riwayat_status_ide_idx on public.ide_riwayat_status (ide_id, tanggal desc);

create trigger trg_ide_riwayat_status_append_only
  before update or delete on public.ide_riwayat_status
  for each row
  execute function public.tolak_ubah_log();

-- Tim proyek (BR-316) ---------------------------------------------------------
create table public.ide_tim (
  id               uuid primary key default gen_random_uuid(),
  ide_id           uuid not null references public.ide(id) on delete cascade,
  peran_tim        public.peran_tim not null,
  nik              text not null references public.master_karyawan(id_karyawan)
                     on update cascade on delete restrict,
  nama             text not null,
  departemen       text,
  ditambahkan_oleh text,
  ditambahkan_pada timestamptz not null default now(),
  constraint ide_tim_unik unique (ide_id, peran_tim, nik)
);

comment on table public.ide_tim is
  'Susunan tim proyek (BR-316): CI SPONSOR 1, CI ADVOCATE 0..1, KETUA 1, ANGGOTA maks 20, AHLI PENDUKUNG maks 10.';

create index ide_tim_nik_idx on public.ide_tim (nik);

-- Maksimal 1 untuk CI SPONSOR, CI ADVOCATE, KETUA (masing-masing)
create unique index ide_tim_satu_sponsor_uidx  on public.ide_tim (ide_id) where peran_tim = 'CI_SPONSOR';
create unique index ide_tim_satu_advocate_uidx on public.ide_tim (ide_id) where peran_tim = 'CI_ADVOCATE';
create unique index ide_tim_satu_ketua_uidx    on public.ide_tim (ide_id) where peran_tim = 'KETUA';

-- Batas ANGGOTA (20) dan AHLI PENDUKUNG (10)
create or replace function public.periksa_batas_tim()
returns trigger
language plpgsql
as $$
declare
  v_jml integer;
begin
  if new.peran_tim in ('ANGGOTA', 'AHLI_PENDUKUNG') then
    select count(*) into v_jml
      from public.ide_tim t
     where t.ide_id = new.ide_id
       and t.peran_tim = new.peran_tim
       and t.id <> new.id;

    if new.peran_tim = 'ANGGOTA' and v_jml >= 20 then
      raise exception 'ANGGOTA maksimal 20 orang per ide (BR-316)';
    end if;
    if new.peran_tim = 'AHLI_PENDUKUNG' and v_jml >= 10 then
      raise exception 'AHLI PENDUKUNG maksimal 10 orang per ide (BR-316)';
    end if;
  end if;
  return new;
end;
$$;

comment on function public.periksa_batas_tim() is
  'Trigger penjaga batas jumlah ANGGOTA (20) dan AHLI PENDUKUNG (10) — BR-316';

create trigger trg_ide_tim_batas
  before insert or update on public.ide_tim
  for each row
  execute function public.periksa_batas_tim();

-- Lesson Learned untuk ide DITUTUP (BR-314) ----------------------------------
create table public.ide_lessons_learned (
  id             uuid primary key default gen_random_uuid(),
  ide_id         uuid not null references public.ide(id) on delete cascade,
  penyebab       public.penyebab_penutupan not null,
  uraian_kejadian text not null,
  pelajaran      text not null,
  rekomendasi    text not null,
  link_dokumen   text,
  dicatat_oleh   text not null,
  dicatat_pada   timestamptz not null default now(),
  constraint ide_lessons_learned_ide_unik unique (ide_id),
  constraint ide_lessons_learned_isi_cek check (
    length(btrim(uraian_kejadian)) > 0
    and length(btrim(pelajaran)) > 0
    and length(btrim(rekomendasi)) > 0
  )
);

comment on table public.ide_lessons_learned is
  'Lesson Learned wajib untuk ide DITUTUP (BR-314).';
