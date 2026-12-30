import type { ReactNode } from 'react'
import { Activity, Award, FileSpreadsheet, Info, Lightbulb, Target, Users } from 'lucide-react'
import { useLang } from '@/app/context/LangContext'
import AnalyticsStatCard, { type AnalyticsCardTone } from '@/app/components/ui/AnalyticsStatCard'
import SectionCard from '@/app/components/dashboard/SectionCard'
import IdeVsNilaiChart from '@/app/components/dashboard/IdeVsNilaiChart'
import StatusProyekDonut from '@/app/components/dashboard/StatusProyekDonut'
import SavingPerUnitChart from '@/app/components/dashboard/SavingPerUnitChart'
import AgingFunnel from '@/app/components/dashboard/AgingFunnel'
import LeaderboardUnit from '@/app/components/dashboard/LeaderboardUnit'
import { LABEL_DUMMY, RINGKASAN } from '@/app/data/demoDashboard'

/**
 * Dashboard (FR-108) — 6 kartu metrik + 5 infografis (pola PA, palet tanpa ungu/pink).
 * Seluruh angka masih DATA DUMMY sampai server `/api/dashboard` aktif.
 */
export default function DashboardPage() {
  const { t } = useLang()

  const kartu: {
    judul: string
    nilai: string | number
    sub: string
    tone: AnalyticsCardTone
    ikon: ReactNode
  }[] = [
    {
      judul: 'Ide diajukan',
      nilai: RINGKASAN.totalIde,
      sub: 'Siklus 1 Jan – 30 Nov (D-09)',
      tone: 'navy',
      ikon: <Lightbulb className="h-5 w-5" />,
    },
    {
      judul: 'Direkomendasikan',
      nilai: RINGKASAN.direkomendasikan,
      sub: 'NILAI ≥ 80 (BR-306)',
      tone: 'teal',
      ikon: <Target className="h-5 w-5" />,
    },
    {
      judul: 'Proyek dijalankan',
      nilai: RINGKASAN.proyekAktif,
      sub: 'Status DIJALANKAN (BR-311)',
      tone: 'emerald',
      ikon: <Activity className="h-5 w-5" />,
    },
    {
      judul: 'Proyek selesai',
      nilai: RINGKASAN.proyekSelesai,
      sub: 'Status SELESAI (BR-312)',
      tone: 'slate',
      ikon: <Award className="h-5 w-5" />,
    },
    {
      judul: 'Saving terverifikasi',
      nilai: `Rp ${RINGKASAN.savingTerverifikasi.toFixed(2)} M`,
      sub: `Target Rp ${RINGKASAN.savingTarget.toFixed(2)} M (BR-507)`,
      tone: 'amber',
      ikon: <FileSpreadsheet className="h-5 w-5" />,
    },
    {
      judul: 'Partisipasi karyawan',
      nilai: `${RINGKASAN.partisipasi}%`,
      sub: 'Per unit s.d. November',
      tone: 'terracotta',
      ikon: <Users className="h-5 w-5" />,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#1A284F]">{t('nav.dashboard')}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan capaian Continuous Improvement — angka final menyusul dari server <code>/api</code>.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5DFC3] bg-[#FDF3E6] px-3 py-1 text-[11px] font-semibold text-[#8A5A17]">
          <Info className="h-3.5 w-3.5" />
          {LABEL_DUMMY}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kartu.map((k, i) => (
          <AnalyticsStatCard
            key={k.judul}
            index={i}
            tone={k.tone}
            title={k.judul}
            value={k.nilai}
            subtitle={k.sub}
            icon={k.ikon}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <SectionCard
          judul="Ide masuk vs dinilai vs rekomendasi"
          sub="Per bulan, siklus Jan–Nov 2026"
          delay={40}
          className="xl:col-span-2"
        >
          <IdeVsNilaiChart />
        </SectionCard>
        <SectionCard judul="Status proyek implementasi" sub="Distribusi seluruh proyek aktif & selesai" delay={80}>
          <StatusProyekDonut />
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <SectionCard
          judul="Saving terverifikasi vs target"
          sub="Per unit usaha · Rp miliar · hanya status TERVERIFIKASI (BR-507)"
          delay={40}
          className="xl:col-span-2"
        >
          <SavingPerUnitChart />
        </SectionCard>
        <SectionCard judul="Funnel aging antrean" sub="Batas eskalasi Komite (BR-406)" delay={80}>
          <AgingFunnel />
        </SectionCard>
      </div>

      <SectionCard judul="Peringkat partisipasi per unit usaha" sub="Ide diajukan, poin diperoleh, % partisipasi" delay={40}>
        <LeaderboardUnit />
      </SectionCard>

      <p className="rounded-2xl border border-slate-200 bg-[#F4F6FC] p-4 text-[11px] text-slate-600">
        Warna grafik memakai token <code>--chart-santan-1…8</code> (8 aspek QCDSMPEI, tanpa ungu &amp; pink) —
        lihat <code>src/styles/theme.css</code> dan <code>docs/UI_GUIDELINES_SANTAN.md</code>.
      </p>
    </div>
  )
}
