import { useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router'
import { motion } from 'motion/react'
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  IdCard,
  KeyRound,
  Pencil,
  Network,
  Lightbulb,
  LockKeyhole,
  Trophy,
  UserRound,
} from 'lucide-react'
import { bacaSesi, hapusSesi } from '@/app/auth/session'
import { logoutServer, profilServer, type ProfilKaryawan } from '@/app/auth/api'
import ModalGantiPassword from '@/app/components/ModalGantiPassword'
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
  const { profil, setProfil, galatProfil } = useOutletContext<{
    profil: ProfilKaryawan | null
    setProfil: (profil: ProfilKaryawan) => void
    galatProfil: string
  }>()
  const [galatFoto, setGalatFoto] = useState('')
  const [mengunggah, setMengunggah] = useState(false)
  const [gantiPassword, setGantiPassword] = useState(false)
  if (!sesi) return null

  const unit = cariUnitUsaha(sesi.unit)
  const nama = profil?.nama ?? sesi.nama
  const gantiFoto = async (file: File) => {
    setGalatFoto('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setGalatFoto('Pilih foto JPG, PNG, atau WebP maksimal 5 MB.')
      return
    }
    setMengunggah(true)
    try {
      const gambar = await createImageBitmap(file)
      const kanvas = document.createElement('canvas')
      kanvas.width = kanvas.height = 256
      const konteks = kanvas.getContext('2d')
      const sisi = Math.min(gambar.width, gambar.height)
      konteks?.drawImage(gambar, (gambar.width - sisi) / 2, (gambar.height - sisi) / 2, sisi, sisi, 0, 0, 256, 256)
      gambar.close()
      if (!konteks) throw new Error('Foto tidak dapat diproses.')
      const hasil = await profilServer(kanvas.toDataURL('image/jpeg', 0.85))
      if (hasil.ok) setProfil(hasil.data)
      else setGalatFoto(hasil.offline ? 'Server tidak tersedia. Foto belum disimpan.' : `${hasil.kode}: ${hasil.pesan}`)
    } catch {
      setGalatFoto('Foto tidak dapat diproses.')
    } finally {
      setMengunggah(false)
    }
  }
  const keluar = () => {
    void logoutServer()
    hapusSesi()
    navigate('/login', { replace: true })
  }
  const info = [
    { label: 'ID Karyawan', nilai: sesi.idKaryawan, ikon: IdCard, warna: '#1E6091', bg: '#EAF4FA' },
    { label: 'Unit Usaha', nilai: unit?.unit ?? (sesi.unit || '—'), ikon: Building2, warna: '#248277', bg: '#E8F6F3' },
    { label: 'Divisi', nilai: profil?.divisi ?? '—', ikon: BadgeCheck, warna: '#B4652A', bg: '#FCF1E8' },
    { label: 'Departemen', nilai: profil?.departemen || '—', ikon: Network, warna: '#3F7A4D', bg: '#EDF7F0' },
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
            {profil?.foto_profil ? <img src={profil.foto_profil} alt="Foto profil" className="size-full rounded-3xl object-cover" /> : inisial(nama)}
            <label className="absolute -bottom-1 -right-1 grid size-9 cursor-pointer place-items-center rounded-full border-2 border-[#213d70] bg-white text-[#1A284F] shadow focus-within:ring-2 focus-within:ring-cyan-300" title="Ganti foto profil">
              <Pencil className="size-4" />
              <input type="file" className="sr-only" aria-label="Ganti foto profil" accept="image/jpeg,image/png,image/webp" disabled={mengunggah} onChange={(e) => {
                const file = e.currentTarget.files?.[0]
                e.currentTarget.value = ''
                if (file) void gantiFoto(file)
              }} />
            </label>
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="mt-1 truncate text-2xl font-bold sm:text-3xl">{nama}</h2>
            <p className="mt-2 text-sm text-white/70">{profil?.jabatan || '—'}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {profil?.role && (
                <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold">
                  {profil.role}
                </span>
              )}
            </div>
          </div>
          {unit?.logo && <img src={unit.logo} alt={unit.kode} className="h-20 w-20 object-contain drop-shadow-lg" />}
        </div>
      </motion.section>
      {mengunggah && <p role="status" className="text-sm text-slate-600">Menyimpan foto profil…</p>}
      {(galatFoto || galatProfil) && <p role="alert" className="text-sm text-red-700">{galatFoto || galatProfil}</p>}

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
