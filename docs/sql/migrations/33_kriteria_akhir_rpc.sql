-- =============================================================================
-- 33_kriteria_akhir_rpc.sql
-- SANTAN — G3 (tambahan) — FR-SET-004 / FR-AKH-001 (PR-105, PR-504)
-- RPC pengganti seluruh item master_kriteria_akhir per kelompok dalam SATU transaksi.
-- Trigger trg_kriteria_akhir_total_bobot bersifat DEFERRABLE INITIALLY DEFERRED (Σ bobot
-- per kelompok = 1,00, BR-406) sehingga REST terpisah (delete lalu insert) tidak dapat
-- memenuhinya; fungsi ini mengganti seluruh himpunan lalu constraint diperiksa saat commit.
-- =============================================================================

create or replace function public.simpan_kriteria_akhir(
  p_kelompok public.kelompok_kriteria,
  p_items    jsonb,
  p_oleh     text
)
returns integer
language plpgsql
as $$
declare
  v_jumlah integer;
  v_total  numeric;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'items harus berupa larik JSON';
  end if;

  select count(*) into v_jumlah from jsonb_array_elements(p_items);
  if v_jumlah < 1 or v_jumlah > 50 then
    raise exception 'jumlah item harus 1–50; saat ini %', v_jumlah;
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where coalesce(btrim(e->>'kode'), '') = ''
       or coalesce(btrim(e->>'nama'), '') = ''
       or coalesce(btrim(e->>'tahap'), '') = ''
  ) then
    raise exception 'setiap item wajib kode, nama, tahap';
  end if;

  if p_kelompok = 'QCC_QCP' and exists (
    select 1 from jsonb_array_elements(p_items) e
    where upper(btrim(e->>'tahap')) not in ('DEFINE', 'MEASURE', 'ANALYZE', 'IMPROVE', 'CONTROL')
  ) then
    raise exception 'tahap kelompok QCC_QCP harus salah satu DEFINE / MEASURE / ANALYZE / IMPROVE / CONTROL';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where (e->>'bobot') is null
       or (e->>'bobot')::numeric <= 0
       or (e->>'bobot')::numeric > 1
  ) then
    raise exception 'bobot item harus > 0 dan <= 1';
  end if;

  select sum((e->>'bobot')::numeric) into v_total from jsonb_array_elements(p_items) e;
  if abs(v_total - 1.0) > 0.0001 then
    raise exception 'Total BOBOT kriteria akhir harus 1,00 (BR-406); saat ini %', v_total;
  end if;

  delete from public.master_kriteria_akhir where kelompok = p_kelompok;

  insert into public.master_kriteria_akhir (kode, kelompok, tahap, urutan, nama, bobot, panduan, aktif)
  select
    upper(btrim(e->>'kode')),
    p_kelompok,
    upper(btrim(e->>'tahap')),
    coalesce(
      (e->>'urutan')::smallint,
      (row_number() over (order by (e->>'urutan')::numeric nulls last, btrim(e->>'kode')))::smallint
    ),
    btrim(e->>'nama'),
    (e->>'bobot')::numeric(6,4),
    e->'panduan',
    coalesce((e->>'aktif')::boolean, true)
  from jsonb_array_elements(p_items) e;

  return v_jumlah;
end;
$$;

comment on function public.simpan_kriteria_akhir(public.kelompok_kriteria, jsonb, text) is
  'FR-SET-004: ganti seluruh item master_kriteria_akhir satu kelompok (atomik; Σ bobot aktif = 1,00 BR-406; dipanggil api/kriteria/akhir)';

revoke all on function public.simpan_kriteria_akhir(public.kelompok_kriteria, jsonb, text) from public;
revoke all on function public.simpan_kriteria_akhir(public.kelompok_kriteria, jsonb, text) from anon, authenticated;
grant execute on function public.simpan_kriteria_akhir(public.kelompok_kriteria, jsonb, text) to service_role;
