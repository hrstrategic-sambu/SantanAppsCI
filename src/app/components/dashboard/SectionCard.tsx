import type { ReactNode } from 'react'

/** Kartu panel infografis (pembungkus konsisten untuk grafik dashboard). */
export default function SectionCard({
  judul,
  sub,
  kanan,
  children,
  delay = 0,
  className = '',
}: {
  judul: string
  sub?: string
  kanan?: ReactNode
  children: ReactNode
  delay?: number
  className?: string
}) {
  return (
    <section
      style={{ animationDelay: `${delay}ms` }}
      className={`pa-infographic-surface rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-[#1A284F]">{judul}</h2>
          {sub && <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>}
        </div>
        {kanan}
      </div>
      {children}
    </section>
  )
}
