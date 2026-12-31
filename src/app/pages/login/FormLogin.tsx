import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { ArrowLeft, Building2, Eye, EyeOff, LogIn, ShieldCheck } from 'lucide-react'
import { useLang } from '@/app/context/LangContext'
import { cn } from '@/app/utils/cn'
import type { UnitUsaha } from '@/app/data/unitUsaha'
import { PERAN_DEMO, pinSesuaiDemo, simpanSesi } from '@/app/auth/session'
import { loginServer } from '@/app/auth/api'

/** Langkah 2 login (format PA): kartu form `max-w-[420px] bg-white/80 backdrop-blur-md rounded-2xl`. */
export default function FormLogin({ unit, onKembali }: { unit: UnitUsaha; onKembali: () => void }) {
  const { t } = useLang()
  const navigate = useNavigate()
  const [idKaryawan, setIdKaryawan] = useState('')
  const [pin, setPin] = useState('')
  const [lihatPin, setLihatPin] = useState(false)
  const [galat, setGalat] = useState('')
  const [memproses, setMemproses] = useState(false)

  const kirim = async (e: FormEvent) => {
    e.preventDefault()
    const id = idKaryawan.trim()
    if (id.length < 4) {
      setGalat(t('login.errId'))
      return
    }
    if (pin.length !== 4) {
      setGalat(t('login.errPin'))
      return
    }

    setMemproses(true)
    // Server /api/auth/login (FR-AUTH-001). Bila /api tidak tersedia (preview statis) → mode demo lokal.
    const hasil = await loginServer(id, pin)
    if (hasil.ok) {
      const p = hasil.data.pengguna
      simpanSesi({ idKaryawan: p.id_karyawan, nama: p.nama, unit: p.unit_usaha, peran: p.peran })
    } else if (hasil.offline) {
      if (!pinSesuaiDemo(id, pin)) {
        setMemproses(false)
        setGalat(t('login.errPin'))
        return
      }
      simpanSesi({ idKaryawan: id, nama: id, unit: unit.unit, peran: PERAN_DEMO })
    } else {
      setMemproses(false)
      setGalat(hasil.pesan)
      return
    }
    navigate('/dashboard', { replace: true })
  }

  return (
    <motion.div
      key="form-login"
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -16, scale: 0.97 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-[420px] rounded-2xl border border-white/80 bg-white/80 px-8 py-8 shadow-xl backdrop-blur-md"
    >
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1A284F] text-white">
          {unit.logo ? (
            <img src={unit.logo} alt={unit.kode} className="h-8 w-8 object-contain" />
          ) : (
            <Building2 className="h-5 w-5" />
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-[#1A284F]">{unit.unit}</p>
          <p className="truncate text-[11px] text-gray-500">{unit.namaLengkap}</p>
        </div>
      </div>

      <form onSubmit={kirim} className="space-y-4">
        <div>
          <label htmlFor="id-karyawan" className="mb-1.5 block text-sm font-medium text-slate-700">
            {t('login.idKaryawan')}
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
            placeholder="mis. 20180123"
            className="w-full rounded-xl border border-transparent bg-[#f3f3f5] px-4 py-3 text-sm text-slate-800 outline-none transition-colors focus:border-[#1A284F] focus:bg-white"
          />
        </div>

        <div>
          <label htmlFor="pin" className="mb-1.5 block text-sm font-medium text-slate-700">
            {t('login.pin')}
          </label>
          <div className="relative">
            <input
              id="pin"
              name="pin"
              type={lihatPin ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={4}
              autoComplete="current-password"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                setGalat('')
              }}
              placeholder="••••"
              className="w-full rounded-xl border border-transparent bg-[#f3f3f5] px-4 py-3 pr-11 text-sm tracking-[0.4em] text-slate-800 outline-none transition-colors focus:border-[#1A284F] focus:bg-white"
            />
            <button
              type="button"
              onClick={() => setLihatPin((v) => !v)}
              aria-label={lihatPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-[#1A284F]"
            >
              {lihatPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-gray-500">
            <ShieldCheck className="h-3.5 w-3.5 text-[#248277]" />
            {t('login.hintPin')}
          </p>
        </div>

        {galat && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">
            {galat}
          </div>
        )}

        <button
          type="submit"
          disabled={memproses}
          className={cn(
            'flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#1A284F] py-3 text-sm font-semibold text-white transition-colors',
            memproses ? 'cursor-not-allowed opacity-60' : 'hover:bg-[#131d3b]',
          )}
        >
          <LogIn className="h-4 w-4" />
          {t('login.masuk')}
        </button>

        <button
          type="button"
          onClick={onKembali}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-slate-500 transition-colors hover:text-[#1A284F]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('login.kembali')}
        </button>

        <div className="border-t border-slate-100 pt-3 text-center">
          <button
            type="button"
            onClick={() => navigate('/cek-status')}
            className="text-xs font-semibold text-[#2F5597] hover:underline"
          >
            {t('login.cekStatus')}
          </button>
        </div>
      </form>
    </motion.div>
  )
}
