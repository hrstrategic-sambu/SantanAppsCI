-- =============================================================================
-- 06_seed_master_kpi.sql
-- SANTAN — G1 Fondasi
-- PR : PR-202 (Master KPI CI)
-- BR : BR-209, Lampiran A.1 (bobot, target, satuan, formula, cap) & A.2 (metode, aturan), D-04, D-05
-- Catatan: kolom `definisi` diisi rumusan turunan dari INDIKATOR + METODE PENGUKURAN
--          dan dapat disunting Administrator/Komite (BR-209).
-- =============================================================================

insert into public.master_kpi
  (kode, peran, definisi_peran, indikator_penilaian, definisi, bobot, target_default, satuan,
   metode_pengukuran, aturan, formula, formula_jenis, ber_cap, urutan)
values
  -- CIA1 — CI ADVOCATE
  ('CIA1-1', 'CIA1', 'CI ADVOCATE', 'Pelaksanaan dan kontribusi proyek CI',
   'Tingkat pelaksanaan dan kontribusi CI Advocate pada proyek CI, diukur dari progress aktual proyek (%).',
   0.40, 0.2, '%', 'Progress aktual proyek (%)',
   'Proyek mencapai target progres yang ditetapkan atau minimal mencapai fase Define sebelum bulan November',
   'MIN(NILAI/TARGET,1)*BOBOT', 'MIN_RASIO_CAP', true, 1),
  ('CIA1-2', 'CIA1', 'CI ADVOCATE', 'Pelaksanaan pelatihan CI',
   'Keterlaksanaan pelatihan CI yang direncanakan, diukur dari rasio pelatihan terlaksana terhadap pelatihan direncanakan (%).',
   0.40, 1, '%', 'Jumlah pelatihan terlaksana ÷ jumlah pelatihan direncanakan × 100%',
   'Seluruh pelatihan yang direncanakan telah dilaksanakan sesuai jadwal',
   'NILAI/TARGET*BOBOT', 'RASIO_TANPA_CAP', false, 2),
  ('CIA1-3', 'CIA1', 'CI ADVOCATE', 'Umpan balik pelatihan',
   'Mutu pelatihan CI menurut peserta, diukur dari rata-rata nilai umpan balik peserta pada skala 1-5.',
   0.20, 4.25, 'Skala 1–5', 'Rata-rata nilai umpan balik peserta (skala 1–5)',
   'Rata-rata umpan balik minimal 4,25 dari skala 5',
   'MIN(NILAI/TARGET,1)*BOBOT', 'MIN_RASIO_CAP', true, 3),

  -- CIS2 — PIMPINAN MEMILIKI CI ADVOCATE
  ('CIS2-1', 'CIS2', 'PIMPINAN MEMILIKI CI ADVOCATE', 'Pelaksanaan dan kontribusi proyek CI',
   'Keterlibatan pimpinan yang memiliki CI Advocate pada pelaksanaan proyek CI, diukur dari rata-rata progres aktual seluruh proyek (%).',
   0.40, 0.2, '%', 'Rata-rata progres aktual seluruh proyek (%)',
   'Seluruh proyek mencapai target progres atau minimal fase Define sebelum November',
   'MIN(NILAI/TARGET,1)*BOBOT', 'MIN_RASIO_CAP', true, 4),
  ('CIS2-2', 'CIS2', 'PIMPINAN MEMILIKI CI ADVOCATE', 'Dukungan pelatihan',
   'Dukungan pimpinan terhadap pelatihan anggota tim, diukur dari rasio anggota tim yang mengikuti pelatihan terhadap anggota tim wajib pelatihan (%).',
   0.25, 0.5, '%', 'Anggota tim mengikuti pelatihan ÷ anggota tim wajib pelatihan × 100%',
   'Minimal 50% anggota tim mengikuti pelatihan dan sponsor hadir dalam workshop yang ditentukan',
   'MIN(NILAI/TARGET,1)*BOBOT', 'MIN_RASIO_CAP', true, 5),
  ('CIS2-3', 'CIS2', 'PIMPINAN MEMILIKI CI ADVOCATE', 'Dukungan pengumpulan ide',
   'Dukungan pimpinan terhadap pengumpulan ide, diukur dari rasio anggota tim yang mengajukan ide terhadap anggota tim yang telah mengikuti pelatihan (%).',
   0.25, 0.5, '%', 'Anggota tim mengajukan ide ÷ anggota tim yang telah mengikuti pelatihan × 100%',
   'Minimal 50% anggota tim yang telah mengikuti pelatihan mengajukan ide perbaikan',
   'MIN(NILAI/TARGET,1)*BOBOT', 'MIN_RASIO_CAP', true, 6),
  ('CIS2-4', 'CIS2', 'PIMPINAN MEMILIKI CI ADVOCATE', 'Kehadiran saat sesi Workshop bersama JVR',
   'Jumlah kehadiran pimpinan pada sesi Workshop CI bersama JVR.',
   0.10, 1, '%', 'Jumlah kehadiran workshop',
   'Hadir minimal 1 kali pada workshop CI bersama JVR',
   'NILAI/TARGET*BOBOT', 'RASIO_TANPA_CAP', false, 7),

  -- CIS1 — CI SPONSOR TIDAK MEMILIKI TIM
  ('CIS1-1', 'CIS1', 'CI SPONSOR TIDAK MEMILIKI TIM', 'Kehadiran saat sesi Workshop bersama JVR',
   'Jumlah kehadiran CI Sponsor pada sesi Workshop CI bersama JVR.',
   0.70, 1, '%', 'Jumlah kehadiran workshop',
   'Hadir minimal 1 kali pada workshop CI bersama JVR',
   'MIN(NILAI/TARGET,1)*BOBOT', 'MIN_RASIO_CAP', true, 8),
  ('CIS1-2', 'CIS1', 'CI SPONSOR TIDAK MEMILIKI TIM', 'Pelaksanaan dan kontribusi proyek CI',
   'Kontribusi CI Sponsor pada proyek CI, diukur dari progress aktual proyek (%).',
   0.30, 0.2, '%', 'Progress aktual proyek (%)',
   'Proyek mencapai target progres atau minimal fase Define sebelum November',
   'MIN(NILAI/TARGET,1)*BOBOT', 'MIN_RASIO_CAP', true, 9),

  -- NON2 — PIMPINAN YANG MEMILIKI TIM DENGAN KPI
  ('NON2-1', 'NON2', 'PIMPINAN YANG MEMILIKI TIM DENGAN KPI', 'Dukungan pelatihan',
   'Dukungan pimpinan yang memiliki tim ber-KPI terhadap pelatihan anggota tim (%).',
   0.30, 0.5, '%', 'Anggota tim mengikuti pelatihan ÷ anggota tim wajib pelatihan × 100%',
   'Minimal 50% anggota tim mengikuti pelatihan dan pimpinan hadir pada sesi pelatihan yang ditentukan',
   'MIN(NILAI/TARGET,1)*BOBOT', 'MIN_RASIO_CAP', true, 10),
  ('NON2-2', 'NON2', 'PIMPINAN YANG MEMILIKI TIM DENGAN KPI', 'Dukungan pengumpulan ide',
   'Dukungan pimpinan terhadap pengumpulan ide anggota tim yang telah mengikuti pelatihan (%).',
   0.30, 0.5, '%', 'Anggota tim mengajukan ide ÷ anggota tim yang telah mengikuti pelatihan × 100%',
   'Minimal 50% anggota tim yang telah mengikuti pelatihan mengajukan ide perbaikan',
   'MIN(NILAI/TARGET,1)*BOBOT', 'MIN_RASIO_CAP', true, 11),
  ('NON2-3', 'NON2', 'PIMPINAN YANG MEMILIKI TIM DENGAN KPI', 'Pengumpulan ide',
   'Jumlah ide perbaikan yang diajukan pimpinan secara pribadi.',
   0.20, 1, 'Ide', 'Jumlah ide yang diajukan (pribadi)',
   'Mengajukan minimal 1 ide perbaikan',
   'MIN(NILAI/TARGET,1)*BOBOT', 'MIN_RASIO_CAP', true, 12),
  ('NON2-4', 'NON2', 'PIMPINAN YANG MEMILIKI TIM DENGAN KPI', 'Kehadiran pelatihan',
   'Jumlah kehadiran pimpinan pada pelatihan CI.',
   0.20, 1, 'Kali Kehadiran', 'Jumlah kehadiran pelatihan',
   'Mengikuti minimal 1 sesi pelatihan CI',
   'MIN(NILAI/TARGET,1)*BOBOT', 'MIN_RASIO_CAP', true, 13),

  -- NON1 — PIMPINAN YANG TIDAK MEMILIKI TIM DENGAN KPI
  ('NON1-1', 'NON1', 'PIMPINAN YANG TIDAK MEMILIKI TIM DENGAN KPI', 'Kehadiran pelatihan',
   'Jumlah kehadiran pimpinan pada pelatihan CI.',
   0.20, 1, 'Kali Kehadiran', 'Jumlah kehadiran pelatihan',
   'Mengikuti minimal 1 sesi pelatihan CI',
   'MIN(NILAI/TARGET,1)*BOBOT', 'MIN_RASIO_CAP', true, 14),
  ('NON1-2', 'NON1', 'PIMPINAN YANG TIDAK MEMILIKI TIM DENGAN KPI', 'Nilai post-test',
   'Pemahaman pimpinan terhadap materi pelatihan CI, diukur dari nilai post-test (%).',
   0.50, 0.8, '%', 'Nilai post-test (%)',
   'Nilai post-test minimal 80%',
   'MIN((NILAI/100)/TARGET,1)*BOBOT', 'NILAI_PER100_CAP', true, 15),
  ('NON1-3', 'NON1', 'PIMPINAN YANG TIDAK MEMILIKI TIM DENGAN KPI', 'Pengumpulan ide',
   'Jumlah ide perbaikan yang diajukan pimpinan secara pribadi.',
   0.30, 1, 'Ide', 'Jumlah ide yang diajukan',
   'Mengajukan minimal 1 ide perbaikan',
   'MIN(NILAI/TARGET,1)*BOBOT', 'MIN_RASIO_CAP', true, 16)
on conflict (kode) do nothing;
