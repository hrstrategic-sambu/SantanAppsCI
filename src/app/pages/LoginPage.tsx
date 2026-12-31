import { useState } from 'react'
import { AnimatePresence } from 'motion/react'
import logoSG from '@/imports/Logo_Sambu_Group_transparent.png'
import worldMap from '@/imports/image-3.png'
import { useLang } from '@/app/context/LangContext'
import type { UnitUsaha } from '@/app/data/unitUsaha'
import PilihUnitGrid from '@/app/pages/login/PilihUnitGrid'
import FormLogin from '@/app/pages/login/FormLogin'
import FormGantiPassword from '@/app/pages/login/FormGantiPassword'

interface InfoGantiPassword {
  idKaryawan: string
  nama: string
  modeOffline: boolean
}

/**
 * Login SANTAN — format visual sama dengan LoginPage PA:
 * peta dunia di latar → logo Sambu Group + tagline → kartu pilih unit usaha → kartu form.
 */
export default function LoginPage() {
  const { t } = useLang()
  const [unitTerpilih, setUnitTerpilih] = useState<UnitUsaha | null>(null)
  const [gantiPassword, setGantiPassword] = useState<InfoGantiPassword | null>(null)
  const [initialId, setInitialId] = useState('')
  const [tagPasswordBaru, setTagPasswordBaru] = useState(false)

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-white">
      {/* Latar peta dunia (sama seperti PA) */}
      <img
        src={worldMap}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 w-[70%] -translate-x-1/2 -translate-y-1/2 object-contain opacity-60"
      />

      {/* Logo + tagline */}
      <div className="relative z-10 flex flex-col items-center justify-center pb-2 pt-10">
        <img src={logoSG} alt="Sambu Group" className="h-24 object-contain" />
        <p className="mt-2 text-center text-xs font-bold uppercase tracking-[0.22em] text-[#1A284F] sm:text-sm">
          {t('app.tagline')}
        </p>
      </div>

      {/* Konten utama dengan transisi motion (pola PA) */}
      <div className="relative z-10 flex flex-1 items-center justify-center px-4 pb-12">
        <AnimatePresence mode="wait">
          {!unitTerpilih ? (
            <PilihUnitGrid
              key="pilih-unit"
              onPilih={(unit) => {
                setUnitTerpilih(unit)
                setGantiPassword(null)
              }}
            />
          ) : gantiPassword ? (
            <FormGantiPassword
              key="form-ganti-password"
              idKaryawan={gantiPassword.idKaryawan}
              namaKaryawan={gantiPassword.nama}
              unit={unitTerpilih}
              modeOffline={gantiPassword.modeOffline}
              onKembaliLogin={() => {
                setInitialId(gantiPassword.idKaryawan)
                setGantiPassword(null)
              }}
              onBerhasil={(id) => {
                setInitialId(id)
                setTagPasswordBaru(true)
                setGantiPassword(null)
              }}
            />
          ) : (
            <FormLogin
              key="form-login"
              unit={unitTerpilih}
              initialId={initialId}
              tampilkanTagPasswordBaru={tagPasswordBaru}
              onTagDikonsumsi={() => setTagPasswordBaru(false)}
              onKembali={() => {
                setUnitTerpilih(null)
                setInitialId('')
                setTagPasswordBaru(false)
              }}
              onWajibGantiPassword={(info) => setGantiPassword(info)}
            />
          )}
        </AnimatePresence>
      </div>

      <footer className="relative z-10 pb-4 text-center text-xs text-gray-400">{t('login.footer')}</footer>
    </div>
  )
}
