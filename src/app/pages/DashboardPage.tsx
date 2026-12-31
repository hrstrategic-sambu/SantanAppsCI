import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Activity, Award, FileSpreadsheet, Lightbulb, Target, Users } from 'lucide-react'
import { useLang } from '@/app/context/LangContext'
import { ambilDashboard, type DataDashboard } from '@/app/api/dashboard'
import AnalyticsStatCard, { type AnalyticsCardTone } from '@/app/components/ui/AnalyticsStatCard'
import SectionCard from '@/app/components/dashboard/SectionCard'
import IdeVsNilaiChart from '@/app/components/dashboard/IdeVsNilaiChart'
import StatusProyekDonut from '@/app/components/dashboard/StatusProyekDonut'
import SavingPerUnitChart from '@/app/components/dashboard/SavingPerUnitChart'
import AgingFunnel from '@/app/components/dashboard/AgingFunnel'
import LeaderboardUnit from '@/app/components/dashboard/LeaderboardUnit'
import { cariUnitUsaha, UNIT_USAHA } from '@/app/data/unitUsaha'
import {
  AGING_ANTREAN,
  IDE_PER_BULAN,
  PERINGKAT_UNIT,
  RINGKASAN,
  SAVING_UNIT,
  STATUS_PROYEK,
  type BarisPeringkat,
  type IrisanStatus,
  type SavingUnit,
  type TingkatAging,
} from '@/app/data/demoDashboard'
import { KELAS_INPUT } from '@/app/pages/rekap/konstanta'

const TAHUN_INI = new Date().getFullYear()

const WARNA_STATUS: Record<string, string> = {
  dijalankan: '#2F5597',
  persiapan: '#2378A6',
  ditunda: '#EA9942',
  menunggu_penilaian_akhir: '#C07A28',
  selesai: '#248277',
  ditutup: '#475569',
}

const LABEL_STATUS: Record<string, string> = {
  dijalankan: 'Dijalankan',
  persiapan: 'Persiapan & Persetujuan',
  ditunda: 'Ditunda',
  menunggu_penilaian_akhir: 'Menunggu Penilaian Akhir',
  selesai: 'Selesai',
  ditutup: 'Ditutup',
}

/**
 * Dashboard (FR-108 / FR-801) — 6 kartu metrik + 5 infografis; angka dari `GET /api/dashboard`
 * (agregasi nyata; saving hanya TERVERIFIKASI BR-507). Bila `/api` tidak tersedia, memakai data
 * dummy `demoDashboard.ts` dengan badge amber DATA DUMMY.
 */
export default function DashboardPage() {
  const { t } = useLang()
  const [tahun, setTahun] = useState(TAHUN_INI)
  const [data, setData] = useState<DataDashboard | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [galat, setGalat] = useState('')

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await ambilDashboard(tahun)
    if (res.ok) {
      setData(res.data)
    } else if (res.offline) {
      setData(null)
    } else {
      setData(null)
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemuat(false)
  }, [tahun])

  useEffect(() => {
    void muat()
  }, [muat])

  const r = data?.ringkasan
  const savingMiliar = r ? Math.round((r.saving_terverifikasi / 1e9) * 100) / 100 : RINGKASAN.savingTerverifikasi

  const kartu: {
    judul: string
    nilai: string | number
    sub: string
    tone: AnalyticsCardTone
    ikon: ReactNode
  }[] = [
    {
      judul: 'Ide diajukan',
      nilai: r ? r.total_ide : RINGKASAN.totalIde,
      sub: `Tahun siklus ${tahun} · ${r ? r.karyawan_aktif : '—'} karyawan aktif`,
      tone: 'navy',
      ikon: <Lightbulb className="h-5 w-5" />,
    },
    {
      judul: 'Direkomendasikan',
      nilai: r ? r.direkomendasikan : RINGKASAN.direkomendasikan,
      sub: 'Status DIREKOMENDASIKAN (BR-306)',
      tone: 'teal',
      ikon: <Target className="h-5 w-5" />,
    },
    {
      judul: 'Proyek dijalankan',
      nilai: r ? r.proyek_dijalankan : RINGKASAN.proyekAktif,
      sub: 'Status DIJALANKAN (BR-311)',
      tone: 'emerald',
      ikon: <Activity className="h-5 w-5" />,
    },
    {
      judul: 'Proyek selesai',
      nilai: r ? r.proyek_selesai : RINGKASAN.proyekSelesai,
      sub: 'Status SELESAI (BR-312)',
      tone: 'slate',
      ikon: <Award className="h-5 w-5" />,
    },
    {
      judul: 'Saving terverifikasi',
      nilai: `Rp ${savingMiliar.toFixed(2)} M`,
      sub: 'Hanya laporan TERVERIFIKASI (BR-507)',
      tone: 'amber',
      ikon: <FileSpreadsheet className="h-5 w-5" />,
    },
    {
      judul: 'Partisipasi karyawan',
      nilai: `${r ? r.partisipasi : RINGKASAN.partisipasi}%`,
      sub: 'Pengaju ide ÷ karyawan aktif',
      tone: 'terracotta',
      ikon: <Users className="h-5 w-5" />,
    },
  ]

  const ideBulanan = data ? data.ide_per_bulan : IDE_PER_BULAN
  const donutData: IrisanStatus[] = data
    ? Object.entries(data.status_proyek).map(([k, v]) => ({
        nama: LABEL_STATUS[k] ?? k,
        nilai: v,
        warna: WARNA_STATUS[k] ?? '#2F5597',
      }))
    : STATUS_PROYEK
  const savingData: SavingUnit[] = data
    ? UNIT_USAHA.map((u) => ({
        unit: u.kode,
        verifikasi: Math.round(((data.saving_per_unit[u.unit] ?? 0) / 1e9) * 100) / 100,
        target: 0,
      }))
    : SAVING_UNIT
  const agingData: TingkatAging[] = data
    ? [
        { label: '0–3 bulan', jumlah: data.aging.b0_3, warna: '#248277' },
        { label: '3–6 bulan', jumlah: data.aging.b3_6, warna: '#EA9942' },
        { label: '> 6 bulan', jumlah: data.aging.b6_plus, warna: '#B84A4A' },
      ]
    : AGING_ANTREAN
  const peringkatData: BarisPeringkat[] = data
    ? data.peringkat_unit.map((p) => ({
        unit: cariUnitUsaha(p.unit)?.kode ?? p.unit,
        ide: p.ide,
        poin: p.poin,
        partisipasi: p.partisipasi,
      }))
    : PERINGKAT_UNIT

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#1A284F]">{t('nav.dashboard')}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan capaian Continuous Improvement — sumber <code>/api/dashboard</code> (agregasi nyata; fallback
            dummy bila offline).
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <select
            aria-label="Tahun siklus"
            value={tahun}
            onChange={(e) => setTahun(Number(e.target.value))}
            className={KELAS_INPUT}
            disabled={memuat}
          >
            {[TAHUN_INI - 1, TAHUN_INI, TAHUN_INI + 1].map((th) => (
              <option key={th} value={th}>
                {th}
              </option>
            ))}
          </select>
        </div>
      </div>

      {galat && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">{galat}</div>
      )}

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
          <IdeVsNilaiChart data={ideBulanan} />
        </SectionCard>
        <SectionCard judul="Status proyek implementasi" sub="Distribusi seluruh proyek aktif & selesai" delay={80}>
          <StatusProyekDonut data={donutData} />
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <SectionCard
          judul="Saving terverifikasi vs target"
          sub="Per unit usaha · Rp miliar · hanya status TERVERIFIKASI (BR-507)"
          delay={40}
          className="xl:col-span-2"
        >
          <SavingPerUnitChart data={savingData} />
        </SectionCard>
        <SectionCard judul="Funnel aging antrean" sub="Batas eskalasi Komite (BR-406)" delay={80}>
          <AgingFunnel data={agingData} />
        </SectionCard>
      </div>

      <SectionCard judul="Peringkat partisipasi per unit usaha" sub="Ide diajukan, poin diperoleh, % partisipasi" delay={40}>
        <LeaderboardUnit data={peringkatData} />
      </SectionCard>

      {data && data.catatan.length > 0 && (
        <ul className="list-disc space-y-1 rounded-2xl border border-slate-200 bg-white p-4 pl-7 text-[11px] text-slate-600">
          {data.catatan.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
