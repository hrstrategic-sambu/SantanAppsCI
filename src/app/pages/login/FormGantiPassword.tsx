import { useState, type FormEvent } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Check, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react'
import { cn } from '@/app/utils/cn'
import type { UnitUsaha } from '@/app/data/unitUsaha'
import { PASSWORD_DEFAULT, cekAturanPassword, simpanPasswordDemo } from '@/app/auth/session'
import { gantiPasswordServer } from '@/app/auth/api'
import LupaPasswordTooltip from '@/app/pages/login/LupaPasswordTooltip'

interface Props {
  idKaryawan: string
  namaKaryawan: string
  unit: UnitUsaha
  modeOffline: boolean
  onKembaliLogin: () => void
  onBerhasil: (idKaryawan: string) => void
}

export default function FormGantiPassword({
  idKaryawan,
  namaKaryawan,
  unit,
  modeOffline,
  onKembaliLogin,
  onBerhasil,
}: Props) {
  const [passwordBaru, setPasswordBaru] = useState('')
  const [konfirmasi, setKonfirmasi] = useState('')
  const [lihatPassword, setLihatPassword] = useState(false)
  const [galat, setGalat] = useState('')
  const [memproses, setMemproses] = useState(false)
  const [sukses, setSukses] = useState(false)

  const aturan = cekAturanPassword(passwordBaru)
  const cocok = passwordBaru.length > 0 && passwordBaru === konfirmasi
  const bisaSimpan = aturan.valid && cocok && !memproses

  const daftarSyarat = [
    { ok: aturan.minPanjang, label: 'Minimal 8 karakter' },
    { ok: aturan.huruf, label: 'Mengandung huruf (a–z / A–Z)' },
    { ok: aturan.angka, label: 'Mengandung angka (0–9)' },
    { ok: aturan.simbol, label: 'Mengandung simbol (_#*/-$%@! dll)' },
  ]

  const kirim = async (e: FormEvent) => {
    e.preventDefault()
    setGalat('')

    if (!aturan.valid) {
      setGalat('Password belum memenuhi seluruh syarat kombinasi.')
      return
    }
    if (!cocok) {
      setGalat('Konfirmasi password baru tidak sama.')
      return
    }
    if (passwordBaru === PASSWORD_DEFAULT) {
      setGalat('Password baru tidak boleh sama dengan password default.')
      return
    }

    setMemproses(true)
    if (modeOffline) {
      simpanPasswordDemo(idKaryawan, passwordBaru)
      setMemproses(false)
      setSukses(true)
      return
    }

    const hasil = await gantiPasswordServer(passwordBaru, konfirmasi)
    setMemproses(false)
    if (hasil.ok) {
      setSukses(true)
    } else if (hasil.offline) {
      simpanPasswordDemo(idKaryawan, passwordBaru)
      setSukses(true)
    } else {
      setGalat(hasil.pesan)
    }
  }

  return (
    <>
      <motion.div
        key="form-ganti-password"
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -16, scale: 0.97 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[420px] rounded-2xl border border-white/80 bg-white/95 px-7 py-7 shadow-xl backdrop-blur-md"
      >
        <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1A284F] text-white">
            <Lock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-[#1A284F]">Perbaharui Password Anda</h1>
            <p className="truncate text-xs text-slate-500">
              {namaKaryawan} · {unit.namaLengkap}
            </p>
          </div>
        </div>

        <div className="mb-5 rounded-xl border border-amber-200 bg-[#FFF9E6] px-4 py-3 text-xs leading-relaxed text-[#7A5200]">
          Demi keamanan akun, Anda wajib mengganti password default awal ke{' '}
          <strong className="font-semibold">Password Baru</strong> Anda sendiri (tanpa perlu
          menginput ulang password default).
        </div>

        <form onSubmit={kirim} className="space-y-4">
          <div>
            <label htmlFor="pw-baru" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Password Baru
            </label>
            <div className="relative">
              <input
                id="pw-baru"
                type={lihatPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={passwordBaru}
                onChange={(e) => {
                  setPasswordBaru(e.target.value)
                  setGalat('')
                }}
                placeholder="Minimal 8 karakter (huruf, angka, simbol)"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-11 text-sm text-slate-800 outline-none transition-colors focus:border-[#1A284F]"
              />
              <button
                type="button"
                onClick={() => setLihatPassword((v) => !v)}
                aria-label={lihatPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-[#1A284F]"
              >
                {lihatPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="pw-konfirmasi" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Konfirmasi Password Baru
            </label>
            <input
              id="pw-konfirmasi"
              type={lihatPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={konfirmasi}
              onChange={(e) => {
                setKonfirmasi(e.target.value)
                setGalat('')
              }}
              placeholder="Ketik ulang password baru"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition-colors focus:border-[#1A284F]"
            />
            {konfirmasi.length > 0 && !cocok && (
              <p className="mt-1 text-[11px] text-rose-600">Konfirmasi password belum sama.</p>
            )}
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/90 px-4 py-3">
            <p className="mb-2 text-xs font-semibold text-slate-700">Syarat Kombinasi Password:</p>
            <ul className="space-y-1.5">
              {daftarSyarat.map((s) => (
                <li
                  key={s.label}
                  className={cn(
                    'flex items-center gap-2 text-xs transition-colors',
                    s.ok ? 'font-medium text-emerald-700' : 'text-slate-400',
                  )}
                >
                  <Check className={cn('h-3.5 w-3.5 shrink-0', s.ok ? 'text-emerald-600' : 'text-slate-300')} />
                  {s.label}
                </li>
              ))}
            </ul>
          </div>

          {galat && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">
              {galat}
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <LupaPasswordTooltip />
            <button
              type="button"
              onClick={onKembaliLogin}
              className="text-xs font-medium text-slate-600 underline underline-offset-2 hover:text-[#1A284F]"
            >
              Kembali ke Login
            </button>
          </div>

          <button
            type="submit"
            disabled={!bisaSimpan}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white transition-colors',
              bisaSimpan
                ? 'bg-[#1A284F] hover:bg-[#131d3b]'
                : 'cursor-not-allowed bg-[#8A94A8]',
            )}
          >
            <CheckCircle2 className="h-4 w-4" />
            Simpan Password Baru
          </button>
        </form>
      </motion.div>

      <AnimatePresence>
        {sukses && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.25 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-pw-sukses"
              className="w-full max-w-[400px] rounded-2xl bg-white px-7 py-8 text-center shadow-2xl"
            >
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 id="modal-pw-sukses" className="mb-3 text-lg font-bold text-[#1A284F]">
                Password Berhasil Diperbaharui
              </h2>
              <p className="mb-7 text-xs leading-relaxed text-slate-600">
                Selamat, password Anda sudah diperbaharui, pastikan anda selalu mengingat password
                Anda, jangan memberi tahu password anda ke siapapun
              </p>
              <button
                type="button"
                onClick={() => onBerhasil(idKaryawan)}
                className="w-full rounded-xl bg-[#1A284F] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#131d3b]"
              >
                Baik, Mengerti
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
