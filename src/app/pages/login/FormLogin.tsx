import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { ArrowLeft, Building2, Eye, EyeOff, Lock, LogIn } from 'lucide-react'
import { cn } from '@/app/utils/cn'
import type { UnitUsaha } from '@/app/data/unitUsaha'
import { PERAN_DEMO, simpanSesi, verifikasiLoginDemo } from '@/app/auth/session'
import { loginServer } from '@/app/auth/api'
import LupaPasswordTooltip from '@/app/pages/login/LupaPasswordTooltip'

interface Props {
  unit: UnitUsaha
  initialId?: string
  tampilkanTagPasswordBaru?: boolean
  onTagDikonsumsi?: () => void
  onKembali: () => void
  onWajibGantiPassword: (info: { idKaryawan: string; nama: string; modeOffline: boolean }) => void
}

/** Langkah 2 login: kartu form autentikasi ID Karyawan + Password. */
export default function FormLogin({
  unit,
  initialId = '',
  tampilkanTagPasswordBaru = false,
  onTagDikonsumsi,
  onKembali,
  onWajibGantiPassword,
}: Props) {
  const navigate = useNavigate()
  const [idKaryawan, setIdKaryawan] = useState(initialId)
  const [password, setPassword] = useState('')
  const [lihatPassword, setLihatPassword] = useState(false)
  const [galat, setGalat] = useState('')
  const [memproses, setMemproses] = useState(false)
  const [tampilTag, setTampilTag] = useState(tampilkanTagPasswordBaru)

  useEffect(() => {
    if (tampilkanTagPasswordBaru) {
      setTampilTag(true)
      onTagDikonsumsi?.()
    }
  }, [tampilkanTagPasswordBaru, onTagDikonsumsi])

  const bisaSubmit = idKaryawan.trim().length > 0 && password.length > 0 && !memproses

  const kirim = async (e: FormEvent) => {
    e.preventDefault()
    const id = idKaryawan.trim()
    if (!id || !password) {
      return
    }

    setGalat('')
    setMemproses(true)
    const hasil = await loginServer(id, password)

    if (hasil.ok) {
      const p = hasil.data.pengguna
      if (hasil.data.wajib_ganti_password) {
        setMemproses(false)
        onWajibGantiPassword({ idKaryawan: p.id_karyawan, nama: p.nama, modeOffline: false })
        return
      }
      simpanSesi({ idKaryawan: p.id_karyawan, nama: p.nama, unit: p.unit_usaha, peran: p.peran })
    } else if (hasil.offline) {
      const demo = verifikasiLoginDemo(id, password)
      if (!demo.cocok) {
        setMemproses(false)
        setGalat('ID Karyawan atau Password tidak sesuai.')
        return
      }
      if (demo.wajibGanti) {
        setMemproses(false)
        onWajibGantiPassword({ idKaryawan: id, nama: id, modeOffline: true })
        return
      }
      simpanSesi({ idKaryawan: id, nama: id, unit: unit.unit, peran: PERAN_DEMO })
    } else {
      setMemproses(false)
      setGalat(hasil.pesan)
      return
    }

    setTampilTag(false)
    navigate('/dashboard', { replace: true })
  }

  return (
    <motion.div
      key="form-login"
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -16, scale: 0.97 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-[420px] rounded-2xl border border-white/80 bg-white/95 px-7 py-7 shadow-xl backdrop-blur-md"
    >
      <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
        <button
          type="button"
          onClick={onKembali}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-[#1A284F]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Ganti Perusahaan
        </button>
        <div className="flex items-center gap-2">
          {unit.logo ? (
            <img src={unit.logo} alt={unit.kode} className="h-6 w-6 object-contain" />
          ) : (
            <Building2 className="h-5 w-5 text-[#1A284F]" />
          )}
          <span className="text-xs font-bold text-[#1A284F]">{unit.kode}</span>
        </div>
      </div>

      <form onSubmit={kirim} className="space-y-4">
        <div>
          <label htmlFor="id-karyawan" className="mb-1.5 block text-sm font-semibold text-slate-700">
            ID Karyawan
          </label>
          <input
            id="id-karyawan"
            name="idKaryawan"
            autoComplete="username"
            value={idKaryawan}
            onChange={(e) => {
              setIdKaryawan(e.target.value)
              setGalat('')
            }}
            placeholder="Masukkan ID Karyawan Anda"
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition-colors focus:border-[#1A284F]"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700">
              <Lock className="h-3.5 w-3.5 text-slate-500" />
              Password
            </label>
            <LupaPasswordTooltip />
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={lihatPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setGalat('')
              }}
              placeholder="Masukkan Password Anda"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-11 text-sm text-slate-800 outline-none transition-colors focus:border-[#1A284F]"
            />
            <button
              type="button"
              onClick={() => setLihatPassword((v) => !v)}
              aria-label={lihatPassword ? 'Sembunyikan Password' : 'Tampilkan Password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-[#1A284F]"
            >
              {lihatPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {tampilTag && (
            <div className="mt-2.5">
              <span className="inline-block rounded-lg border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-800">
                Gunakan password baru Anda
              </span>
            </div>
          )}
        </div>

        {galat && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">
            {galat}
          </div>
        )}

        <button
          type="submit"
          disabled={!bisaSubmit}
          className={cn(
            'flex w-full items-center justify-center gap-2.5 rounded-xl py-3 text-sm font-semibold text-white transition-colors',
            bisaSubmit ? 'bg-[#1A284F] hover:bg-[#131d3b]' : 'cursor-not-allowed bg-[#8A94A8]',
          )}
        >
          <LogIn className="h-4 w-4" />
          Login
        </button>
      </form>
    </motion.div>
  )
}
