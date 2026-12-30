-- =============================================================================
-- 12_g2_penilaian.sql
-- SANTAN — G2 (Ideation & Implementasi)
-- PR : PR-303 (Penilaian Ideation)
-- BR : BR-304 (gate), BR-305 (skoring 30/30/40), BR-306 (ambang), BR-308 (timpun ulang)
-- =============================================================================

-- Satu baris penilaian per ide; penilaian ulang menimpa baris ini (BR-308) ----
create table public.ide_penilaian (
  id                        uuid primary key default gen_random_uuid(),
  ide_id                    uuid not null references public.ide(id) on delete cascade,
  hasil_tahap_1             public.hasil_gate not null,
  skor_problem_definition   smallint,
  skor_impact_scope         smallint,
  skor_roi                  smallint,
  nilai                     numeric(5,1),
  status_rekomendasi        public.rekomendasi_ide not null,
  catatan_problem_definition text,
  catatan_impact_scope      text,
  catatan_roi               text,
  reviewer_id               text not null,
  reviewer_nama             text not null,
  tanggal_dinilai           timestamptz not null default now(),
  dibuat_pada               timestamptz not null default now(),
  diperbarui_pada           timestamptz not null default now(),
  constraint ide_penilaian_ide_unik unique (ide_id),
  constraint ide_penilaian_skor_cek check (
    (skor_problem_definition is null or skor_problem_definition between 1 and 5)
    and (skor_impact_scope is null or skor_impact_scope between 1 and 5)
    and (skor_roi is null or skor_roi between 1 and 5)
  ),
  constraint ide_penilaian_nilai_cek check (nilai is null or (nilai >= 0 and nilai <= 100)),
  constraint ide_penilaian_konsisten_cek check (
    (hasil_tahap_1 = 'GUGUR'
      and skor_problem_definition is null and skor_impact_scope is null
      and skor_roi is null and nilai is null)
    or
    (hasil_tahap_1 = 'LOLOS'
      and skor_problem_definition is not null and skor_impact_scope is not null
      and skor_roi is not null and nilai is not null)
  )
);

comment on table public.ide_penilaian is
  'Penilaian ide (gate + skoring). Satu baris per ide; penilaian ulang menimpa baris ini (BR-308), riwayat di audit_trail.';
comment on column public.ide_penilaian.nilai is
  'NILAI = round((0,30*s1 + 0,30*s2 + 0,40*s3) / 5 * 100, 1) — BR-305';

create index ide_penilaian_rekomendasi_idx on public.ide_penilaian (status_rekomendasi);
create index ide_penilaian_tanggal_idx     on public.ide_penilaian (tanggal_dinilai desc);

create trigger trg_ide_penilaian_diperbarui
  before update on public.ide_penilaian
  for each row
  execute function public.set_diperbarui_pada();

-- Jawaban kriteria gugur per penilaian (BR-304) -------------------------------
create table public.ide_penilaian_gate (
  id            uuid primary key default gen_random_uuid(),
  penilaian_id  uuid not null references public.ide_penilaian(id) on delete cascade,
  kriteria_kode text not null references public.master_kriteria_gugur(kode)
                  on update cascade,
  jawaban       boolean not null,
  catatan       text,
  constraint ide_penilaian_gate_unik unique (penilaian_id, kriteria_kode)
);

comment on table public.ide_penilaian_gate is
  'Jawaban Ya/Tidak tiap kriteria gugur (BR-304). Satu jawaban Ya pada kriteria aktif = GUGUR.';

create index ide_penilaian_gate_kriteria_idx on public.ide_penilaian_gate (kriteria_kode);
