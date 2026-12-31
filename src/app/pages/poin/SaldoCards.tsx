import type { SaldoPoin } from '@/app/api/poin'

/** Kartu ringkasan saldo poin: masuk · terpakai · ditahan · saldo (BR-609). */
export default function SaldoCards({ saldo }: { saldo: SaldoPoin | null }) {
  const kotak = [
    { label: 'Total masuk', nilai: saldo?.total_masuk ?? 0, kelas: 'border-slate-200 bg-white text-[#1A284F]' },
    { label: 'Terpakai (diserahkan)', nilai: saldo?.total_terpakai ?? 0, kelas: 'border-[#F2DCD2] bg-[#FBECE5]/50 text-[#8A3B22]' },
    { label: 'Ditahan (diajukan/siap)', nilai: saldo?.total_ditahan ?? 0, kelas: 'border-[#F5DFC3] bg-[#FDF3E6] text-[#8A5A17]' },
    { label: 'Saldo tersedia', nilai: saldo?.saldo ?? 0, kelas: 'border-[#BBE0CE] bg-[#E6F4EE] text-[#1E5C3A]' },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {kotak.map((k) => (
        <div key={k.label} className={`rounded-2xl border px-4 py-3 shadow-sm ${k.kelas}`}>
          <p className="text-[11px] font-medium opacity-80">{k.label}</p>
          <p className="mt-0.5 text-2xl font-extrabold tabular-nums">{k.nilai}</p>
        </div>
      ))}
    </div>
  )
}
