import { useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Check, Eye, EyeOff, KeyRound, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/app/utils/cn'
import {
  PASSWORD_DEFAULT,
  cekAturanPassword,
  simpanPasswordDemo,
  type SesiDemo,
} from '@/app/auth/session'
import { gantiPasswordServer } from '@/app/auth/api'

interface Props {
  sesi: SesiDemo
  onClose: () => void
  onBerhasilLogout: () => void
}

export default function ModalGantiPassword({ sesi, onClose, onBerhasilLogout }: Props) {
  const [passwordBaru, setPasswordBaru] = useState('')
  const [konfirmasi, setKonfirmasi] = useState('')
  const [lihatPassword, setLihatPassword] = useState(false)
  const [galat, setGalat] = useState('')
  const [memproses, setMemproses] = useState(false)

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

    if (!aturan.valid || !cocok) return
    if (passwordBaru === PASSWORD_DEFAULT) {
      setGalat('Password baru tidak boleh sama dengan password default.')
      return
    }

    setMemproses(true)
    const hasil = await gantiPasswordServer(passwordBaru, konfirmasi)
    setMemproses(false)

    if (hasil.ok) {
      toast.success('Password berhasil diperbaharui. Silakan login kembali.')
      onClose()
      onBerhasilLogout()
    } else if (hasil.offline) {
      simpanPasswordDemo(sesi.idKaryawan, passwordBaru)
      toast.success('Password berhasil diperbaharui. Silakan login kembali.')
      onClose()
      onBerhasilLogout()
    } else {
      setGalat(hasil.pesan)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-modal-ganti-pw"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-[440px] overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-[#1A284F] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <KeyRound className="h-5 w-5 shrink-0 text-white/90" />
            <div className="leading-tight">
              <h2 id="judul-modal-ganti-pw" className="text-base font-bold">
                Ganti Password
              </h2>
              <p className="text-xs text-white/80">
                {sesi.nama} ({sesi.idKaryawan})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg p-1 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={kirim} className="space-y-4 px-6 py-5">
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-xs leading-relaxed text-[#2F3E75]">
            Masukkan password baru Anda secara langsung tanpa perlu menginput password lama. Setelah
            disimpan, Anda akan otomatis logout untuk login kembali menggunakan password baru.
          </div>

          <div>
            <label htmlFor="modal-pw-baru" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Password Baru
            </label>
            <div className="relative">
              <input
                id="modal-pw-baru"
                type={lihatPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={passwordBaru}
                onChange={(e) => {
                  setPasswordBaru(e.target.value)
                  setGalat('')
                }}
                placeholder="Minimal 8 karakter (huruf, angka, simbol)"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 pr-11 text-sm text-slate-800 outline-none transition-colors focus:border-[#1A284F]"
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
            <label
              htmlFor="modal-pw-konfirmasi"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Konfirmasi Password Baru
            </label>
            <input
              id="modal-pw-konfirmasi"
              type={lihatPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={konfirmasi}
              onChange={(e) => {
                setKonfirmasi(e.target.value)
                setGalat('')
              }}
              placeholder="Ketik ulang password baru"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition-colors focus:border-[#1A284F]"
            />
            {konfirmasi.length > 0 && !cocok && (
              <p className="mt-1 text-[11px] text-rose-600">Konfirmasi password belum sama.</p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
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
                  <Check
                    className={cn('h-3.5 w-3.5 shrink-0', s.ok ? 'text-emerald-600' : 'text-slate-300')}
                  />
                  {s.label}
                </li>
              ))}
            </ul>
          </div>

          {galat && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              {galat}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!bisaSimpan}
              className={cn(
                'rounded-xl px-5 py-2.5 text-xs font-semibold text-white transition-colors',
                bisaSimpan
                  ? 'bg-[#1A284F] hover:bg-[#131d3b]'
                  : 'cursor-not-allowed bg-[#8A94A8]',
              )}
            >
              Simpan Password Baru
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
