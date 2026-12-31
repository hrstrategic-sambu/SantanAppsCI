import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  IdCard,
  KeyRound,
  Languages,
  Lightbulb,
  LockKeyhole,
  ShieldCheck,
  Trophy,
  UserRound,
} from 'lucide-react'
import { bacaSesi, hapusSesi } from '@/app/auth/session'
import { logoutServer } from '@/app/auth/api'
import ModalGantiPassword from '@/app/components/ModalGantiPassword'
import { useLang } from '@/app/context/LangContext'
import { cariUnitUsaha } from '@/app/data/unitUsaha'

function inisial(nama: string) {
  const bagian = nama.trim().split(/\s+/).filter(Boolean)
  return bagian.length > 1 ? `${bagian[0][0]}${bagian.at(-1)?.[0]}`.toUpperCase() : nama.slice(0, 2).toUpperCase()
}

const AKSES = [
  { label: 'Ajukan Ide', sub: 'Buat ide perbaikan baru', to: '/ideation/form', ikon: Lightbulb, warna: '#C86D3B', bg: '#FFF1E8' },
  { label: 'Status Ide', sub: 'Pantau progres pengajuan', to: '/ideation/status', ikon: ClipboardCheck, warna: '#248277', bg: '#E8F6F3' },
  { label: 'Buku Poin', sub: 'Lihat poin dan riwayat', to: '/poin/buku', ikon: Trophy, warna: '#B6504B', bg: '#FCEDEA' },
]

export default function ProfilPage() {
  const sesi = bacaSesi()
  const navigate = useNavigate()
  const { lang } = useLang()
  const [gantiPassword, setGantiPassword] = useState(false)
  if (!sesi) return null

  const unit = cariUnitUsaha(sesi.unit)
  const peran = sesi.peran.map((p) => p.replace(/_/g, ' '))
  const keluar = () => {
    void logoutServer()
    hapusSesi()
    navigate('/login', { replace: true })
  }
  const info = [
    { label: 'ID Karyawan', nilai: sesi.idKaryawan, ikon: IdCard, warna: '#1E6091', bg: '#EAF4FA' },
    { label: 'Unit Usaha', nilai: unit?.unit ?? (sesi.unit || '—'), ikon: Building2, warna: '#248277', bg: '#E8F6F3' },
    { label: 'Peran Utama', nilai: peran[0] ?? '—', ikon: BadgeCheck, warna: '#B4652A', bg: '#FCF1E8' },
    { label: 'Bahasa', nilai: lang === 'id' ? 'Indonesia' : 'English', ikon: Languages, warna: '#3F7A4D', bg: '#EDF7F0' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#1A284F]">Profil</h1>
        <p className="mt-1 text-sm text-slate-500">Informasi akun dan akses Anda di SANTAN.</p>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-3xl bg-[linear-gradient(115deg,#142343,#213d70_58%,#176075)] p-6 text-white shadow-lg sm:p-8"
      >
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-cyan-300/10" />
        <div className="absolute -bottom-24 right-24 h-56 w-56 rounded-full bg-amber-300/10" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center">
          <div className="relative grid h-24 w-24 shrink-0 place-items-center rounded-3xl border border-white/40 bg-cyan-50 text-3xl font-bold text-[#1A284F] shadow-xl">
            {inisial(sesi.nama)}
            <span className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border-4 border-[#213d70] bg-emerald-400 text-white">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-100">Akun Karyawan</p>
            <h2 className="mt-1 truncate text-2xl font-bold sm:text-3xl">{sesi.nama}</h2>
            <p className="mt-2 text-sm text-white/70">{unit?.namaLengkap ?? (sesi.unit || 'Unit usaha belum tersedia')}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {peran.map((p) => (
                <span key={p} className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold">
                  {p}
                </span>
              ))}
            </div>
          </div>
          {unit?.logo && <img src={unit.logo} alt={unit.kode} className="h-20 w-20 object-contain drop-shadow-lg" />}
        </div>
      </motion.section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {info.map((item, i) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.3 }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl" style={{ backgroundColor: item.bg, color: item.warna }}>
              <item.ikon className="h-5 w-5" />
            </span>
            <p className="mt-4 text-xs font-medium text-slate-500">{item.label}</p>
            <p className="mt-1 truncate text-sm font-bold text-[#1A284F]">{item.nilai}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EAF4FA] text-[#1E6091]"><UserRound className="h-5 w-5" /></span>
            <div><h2 className="font-semibold text-[#1A284F]">Akses Cepat</h2><p className="text-xs text-slate-500">Lanjutkan aktivitas Continuous Improvement Anda.</p></div>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {AKSES.map((a) => (
              <Link key={a.to} to={a.to} className="group rounded-2xl border border-slate-200 p-4 transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
                <div className="flex items-start justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ backgroundColor: a.bg, color: a.warna }}><a.ikon className="h-5 w-5" /></span>
                  <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-[#1A284F]" />
                </div>
                <p className="mt-4 text-sm font-bold text-[#1A284F]">{a.label}</p>
                <p className="mt-1 text-xs text-slate-500">{a.sub}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FCF1E8] text-[#B4652A]"><LockKeyhole className="h-5 w-5" /></span>
            <div><h2 className="font-semibold text-[#1A284F]">Keamanan Akun</h2><p className="text-xs text-slate-500">Kelola akses login Anda.</p></div>
          </div>
          <button type="button" onClick={() => setGantiPassword(true)} className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 p-3 text-left text-sm font-semibold text-[#1A284F] transition-colors hover:bg-[#F4F7FB]">
            <KeyRound className="h-4 w-4 text-[#1E6091]" />Ganti Password
          </button>
          <button type="button" onClick={keluar} className="mt-2 w-full rounded-2xl px-3 py-2.5 text-sm font-semibold text-[#B84A4A] transition-colors hover:bg-[#FBECE5]">
            Keluar
          </button>
        </section>
      </div>
      {gantiPassword && <ModalGantiPassword sesi={sesi} onClose={() => setGantiPassword(false)} onBerhasilLogout={keluar} />}
    </div>
  )
}
