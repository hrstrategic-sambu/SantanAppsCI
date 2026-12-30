-- =============================================================================
-- 04_audit_trail.sql
-- SANTAN — G1 Fondasi
-- PR : PR-104 (Audit Trail)
-- BR : BR-803, BR-804, BO-02, NFR-04
-- =============================================================================

create table public.audit_trail (
  id                 bigserial primary key,
  waktu              timestamptz not null default now(),
  pelaku_id_karyawan text,
  pelaku_nama        text,
  pelaku_peran       text,
  modul              text not null,
  entitas            text not null,
  entitas_id         text,
  aksi               text not null,
  nilai_sebelum      jsonb,
  nilai_sesudah      jsonb,
  alasan             text,
  ip                 text,
  user_agent         text
);

comment on table public.audit_trail is
  'Jejak audit append-only (BR-803). UPDATE/DELETE ditolak oleh trigger tolak_perubahan_audit().';
comment on column public.audit_trail.modul is
  'Modul asal aksi, mis. MASTER_KARYAWAN, PENILAIAN_IDEATION, POIN (BR-803)';
comment on column public.audit_trail.entitas is
  'Jenis entitas, mis. IDEA CODE, ID KARYAWAN, KODE KPI';

create index audit_trail_entitas_idx on public.audit_trail (entitas, entitas_id, waktu desc);
create index audit_trail_modul_idx   on public.audit_trail (modul, waktu desc);
create index audit_trail_waktu_idx   on public.audit_trail (waktu desc);
create index audit_trail_pelaku_idx  on public.audit_trail (pelaku_id_karyawan, waktu desc);

create trigger trg_audit_trail_append_only
  before update or delete on public.audit_trail
  for each row
  execute function public.tolak_perubahan_audit();
