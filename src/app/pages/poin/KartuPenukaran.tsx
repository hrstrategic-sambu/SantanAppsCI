import type { BarisPenukaran } from '@/app/api/poin'
import { KELAS_STATUS_PENUKARAN, labelStatusPenukaran, tanggalPendek } from '@/app/pages/poin/konstanta'

function namaHadiah(b: BarisPenukaran): string {
  const k = Array.isArray(b.katalog_hadiah) ? b.katalog_hadiah[0] : b.katalog_hadiah
  return k ? `${k.nama} (${k.kode})` : b.hadiah_id
}

/**
 * Kartu satu penukaran hadiah (BR-609) + aksi Komite: DIAJUKAN → SIAP_DIAMBIL → DISERAHKAN
 * (stok −1 di server) atau DIBATALKAN (catatan wajib, poin kembali).
 */
export default function KartuPenukaran({
  baris,
  bolehKelola,
  memproses,
  onAksi,
}: {
  baris: BarisPenukaran
  bolehKelola: boolean
  memproses: boolean
  onAksi: (id: string, ke: string, catatan?: string) => void
}) {
  const batal = () => {
    const alasan = window.prompt('Alasan pembatalan penukaran (wajib diisi):')
    if (alasan === null) return
    const teks = alasan.trim()
    if (!teks) return
    onAksi(baris.id, 'DIBATALKAN', teks)
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-bold text-[#1A284F]">{baris.nomor}</p>
          <p className="text-xs font-semibold text-slate-800">{namaHadiah(baris)}</p>
          <p className="text-[11px] text-slate-500">
            {baris.nama} · {baris.nik}
            {baris.dept ? ` · ${baris.dept}` : ''}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${KELAS_STATUS_PENUKARAN[baris.status] ?? 'bg-slate-100 text-slate-600'}`}
        >
          {labelStatusPenukaran(baris.status)}
        </span>
      </div>

      <p className="mt-2 text-[11px] text-slate-500">
        Diajukan {tanggalPendek(baris.tanggal_aju)} · <strong className="tabular-nums text-[#1A284F]">{baris.poin} poin</strong>
        {baris.tanggal_proses ? ` · diproses ${tanggalPendek(baris.tanggal_proses)}` : ''}
        {baris.diproses_oleh ? ` oleh ${baris.diproses_oleh}` : ''}
      </p>
      {baris.catatan && <p className="mt-1 text-[11px] text-slate-600">Catatan: {baris.catatan}</p>}

      {bolehKelola && (baris.status === 'DIAJUKAN' || baris.status === 'SIAP_DIAMBIL') && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {baris.status === 'DIAJUKAN' && (
            <button
              type="button"
              onClick={() => onAksi(baris.id, 'SIAP_DIAMBIL')}
              disabled={memproses}
              className="rounded-lg bg-[#1A284F] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#131d3b] disabled:opacity-50"
            >
              Tandai Siap Diambil
            </button>
          )}
          {baris.status === 'SIAP_DIAMBIL' && (
            <button
              type="button"
              onClick={() => onAksi(baris.id, 'DISERAHKAN')}
              disabled={memproses}
              className="rounded-lg bg-[#1E5C3A] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#17492E] disabled:opacity-50"
            >
              Serahkan (poin dipotong)
            </button>
          )}
          <button
            type="button"
            onClick={batal}
            disabled={memproses}
            className="rounded-lg border border-[#F2DCD2] bg-[#FBECE5] px-3 py-1.5 text-[11px] font-semibold text-[#8A3B22] transition-colors hover:bg-[#F7DDD1] disabled:opacity-50"
          >
            Batalkan
          </button>
        </div>
      )}
    </div>
  )
}
