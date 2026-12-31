import { ArrowLeft } from 'lucide-react'
import GateKriteria from '@/app/pages/penilaian/GateKriteria'
import SkorAspek from '@/app/pages/penilaian/SkorAspek'
import RincianIde from '@/app/pages/penilaian/RincianIde'
import HasilPenilaian from '@/app/pages/penilaian/HasilPenilaian'
import { AMBANG_REVISI, KATEGORI_SAH } from '@/app/pages/penilaian/konstanta'
import { usePenilaianForm } from '@/app/pages/penilaian/usePenilaianForm'

/**
 * Layar Penilaian Ideation (PR-303, FR-IDE-005): gate 4 kriteria → skor 3 aspek 1–5 →
 * pratinjau NILAI & rekomendasi → kategori wajib bila ≥ 65 → `POST /api/ide/{code}/nilai`.
 */
export default function FormPenilaian({
  ideaCode,
  onKembali,
  onSelesai,
}: {
  ideaCode: string
  onKembali: () => void
  onSelesai: () => void
}) {
  const f = usePenilaianForm(ideaCode, onSelesai)

  if (f.memuat) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Memuat rincian ide…</div>
    )
  }

  if (f.hasil) {
    return <HasilPenilaian hasil={f.hasil} onKembali={onKembali} />
  }

  if (!f.rincian) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
        {f.galat || 'Rincian ide tidak tersedia.'}
        <button type="button" onClick={onKembali} className="ml-2 font-semibold underline">
          Kembali
        </button>
      </div>
    )
  }

  const kategoriWajib = f.nilaiLokal !== null && f.nilaiLokal >= AMBANG_REVISI

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onKembali}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#1A284F]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Kembali ke antrean
      </button>

      <RincianIde ide={f.rincian.ide} target={f.rincian.target} />

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h3 className="mb-1 text-sm font-bold text-[#1A284F]">1 · Kriteria gugur (gate)</h3>
        <p className="mb-3 text-[11px] text-slate-500">Satu jawaban “Ya” ⇒ GUGUR - TIDAK LANJUT SKORING (BR-304).</p>
        <GateKriteria
          kriteria={f.rincian.kriteria_gugur}
          jawaban={f.jawaban}
          catatan={f.catatanGate}
          onJawab={f.jawabGate}
          onCatatan={f.catatGate}
        />
      </div>

      {f.gugur ? (
        <div className="rounded-2xl border border-[#F2DCD2] bg-[#FBECE5]/60 p-4 text-xs text-[#8A3B22]">
          Ide <strong>GUGUR - TIDAK LANJUT SKORING</strong> karena minimal satu kriteria gugur dijawab “Ya”.
          Rekomendasi otomatis: <strong>TIDAK DIREKOMENDASIKAN</strong>. Skoring tidak diperlukan.
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <h3 className="mb-1 text-sm font-bold text-[#1A284F]">2 · Skoring aspek (1–5)</h3>
          <p className="mb-3 text-[11px] text-slate-500">
            Problem Definition 30% · Impact &amp; Scope 30% · ROI sederhana 40% (BR-305).
          </p>
          <SkorAspek
            kriteria={f.rincian.kriteria_skor}
            skor={f.skor}
            catatan={f.catatanSkor}
            onSkor={f.beriSkor}
            onCatatan={f.catatSkor}
          />

          <div className="mt-4 flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="kategori" className="mb-1 block text-xs font-semibold text-slate-600">
                Kategori proyek {kategoriWajib ? '(wajib)' : '(opsional)'}
              </label>
              <select
                id="kategori"
                value={f.kategori}
                onChange={(e) => f.setKategori(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#1A284F]"
              >
                <option value="">— pilih —</option>
                {KATEGORI_SAH.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#F4F6FC] px-3.5 py-2 text-xs">
              <p className="text-slate-500">NILAI (pratinjau)</p>
              <p className="text-lg font-extrabold tabular-nums text-[#1A284F]">{f.nilaiLokal ?? '—'}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#F4F6FC] px-3.5 py-2 text-xs">
              <p className="text-slate-500">Rekomendasi</p>
              <p className="text-sm font-semibold text-[#1A284F]">{f.rekomendasi ?? '—'}</p>
            </div>
          </div>
        </div>
      )}

      {f.galat && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">
          {f.galat}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void f.kirim()}
          disabled={f.memproses}
          className={
            f.memproses
              ? 'cursor-not-allowed rounded-xl bg-[#1A284F] px-4 py-2 text-xs font-semibold text-white opacity-60'
              : 'rounded-xl bg-[#1A284F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]'
          }
        >
          {f.memproses ? 'Menyimpan…' : 'Simpan Penilaian'}
        </button>
      </div>
    </div>
  )
}
