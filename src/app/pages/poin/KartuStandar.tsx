import { useState } from 'react'
import { Save } from 'lucide-react'
import { toast } from 'sonner'
import type { BarisStandar } from '@/app/api/poin'
import { LABEL_STANDAR, tanggalPendek } from '@/app/pages/poin/konstanta'

const kelasInput =
  'w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs tabular-nums text-slate-700 outline-none focus:border-[#1A284F]'

interface Medan {
  id: string
  label: string
  nilai: number
}

function medanDari(kunci: string, nilai: unknown): Medan[] {
  const info = LABEL_STANDAR[kunci]
  if (Array.isArray(nilai)) {
    return nilai.map((v, i) => ({
      id: `i${i}`,
      label: info?.nilaiLabel?.[i] ?? `Nilai ${i + 1}`,
      nilai: Number(v),
    }))
  }
  if (nilai !== null && typeof nilai === 'object') {
    return Object.entries(nilai as Record<string, unknown>).map(([k, v]) => ({
      id: k,
      label: info?.fieldLabel?.[k] ?? k,
      nilai: Number(v),
    }))
  }
  return [{ id: 'nilai', label: info?.judul ?? kunci, nilai: Number(nilai) }]
}

/**
 * Satu kartu parameter `standar_poin` (FR-POIN-001/FR-POIN-006) dengan editor sesuai
 * bentuk nilainya: larik (poin tim per band), objek (poin orang / bobot peran), atau angka.
 * Kirim ulang = `PATCH /api/poin/standar/{kunci}`; BR-608: tidak retroaktif.
 */
export default function KartuStandar({
  baris,
  onSimpan,
  sibuk,
}: {
  baris: BarisStandar
  onSimpan: (kunci: string, nilai: unknown) => Promise<boolean>
  sibuk: boolean
}) {
  const info = LABEL_STANDAR[baris.kunci]
  const medan = medanDari(baris.kunci, baris.nilai)
  const bentuk = Array.isArray(baris.nilai) ? 'larik' : baris.nilai !== null && typeof baris.nilai === 'object' ? 'objek' : 'angka'
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(medan.map((m) => [m.id, String(m.nilai)])),
  )

  const simpan = async () => {
    const angka = medan.map((m) => Number(draft[m.id]))
    if (angka.some((n) => !Number.isFinite(n))) {
      toast.error('Semua nilai harus berupa angka')
      return
    }
    if (angka.some((n) => n < 0)) {
      toast.error('Nilai tidak boleh negatif')
      return
    }
    let nilaiBaru: unknown
    if (bentuk === 'larik') nilaiBaru = angka
    else if (bentuk === 'objek') nilaiBaru = Object.fromEntries(medan.map((m, i) => [m.id, angka[i]]))
    else nilaiBaru = angka[0]
    await onSimpan(baris.kunci, nilaiBaru)
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#1A284F]">{info?.judul ?? baris.kunci}</p>
          <p className="font-mono text-[10px] text-slate-400">
            {baris.kunci} · {info?.rujukan ?? 'parameter'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void simpan()}
          disabled={sibuk}
          className={
            sibuk
              ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-500'
              : 'inline-flex items-center gap-1.5 rounded-xl bg-[#1A284F] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#131d3b]'
          }
        >
          <Save className="h-3.5 w-3.5" />
          {sibuk ? 'Menyimpan…' : 'Simpan'}
        </button>
      </div>

      <div className={`mt-3 grid gap-2 ${medan.length > 1 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1 max-w-[220px]'}`}>
        {medan.map((m) => (
          <label key={m.id} className="text-[10px] font-medium text-slate-500">
            {m.label}
            <input
              type="number"
              step="any"
              inputMode="decimal"
              value={draft[m.id] ?? ''}
              onChange={(e) => setDraft((d) => ({ ...d, [m.id]: e.target.value }))}
              className={`mt-0.5 ${kelasInput}`}
            />
          </label>
        ))}
      </div>

      {baris.keterangan && <p className="mt-2 text-[11px] text-slate-500">{baris.keterangan}</p>}
      <p className="mt-1 text-[10px] text-slate-400">
        Diperbarui {tanggalPendek(baris.diperbarui_pada)}
        {baris.diperbarui_oleh ? ` oleh ${baris.diperbarui_oleh}` : ''}
      </p>
    </div>
  )
}
