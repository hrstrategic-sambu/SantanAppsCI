import { motion } from 'motion/react'
import { Building2 } from 'lucide-react'
import { useLang } from '@/app/context/LangContext'
import { UNIT_USAHA, type UnitUsaha } from '@/app/data/unitUsaha'

/** Langkah 1 login (format PA): grid kartu unit usaha dengan logo & kode unit. */
export default function PilihUnitGrid({ onPilih }: { onPilih: (unit: UnitUsaha) => void }) {
  const { t } = useLang()

  return (
    <motion.div
      key="pilih-unit"
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -18, scale: 0.97 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex w-full max-w-[980px] flex-col items-center"
    >
      <p className="mb-6 text-center text-sm font-medium text-gray-500">{t('login.pilihUnit')}</p>

      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {UNIT_USAHA.map((unit, idx) => (
          <motion.button
            key={unit.uid}
            type="button"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, delay: idx * 0.035, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -4, scale: 1.015 }}
            whileTap={{ scale: 0.985 }}
            onClick={() => onPilih(unit)}
            className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-white/90 bg-white/75 px-5 py-6 text-center shadow-md backdrop-blur-md transition-colors hover:bg-white/95 hover:shadow-lg"
          >
            {unit.logo ? (
              <div
                className="mb-3 flex h-14 w-14 items-center justify-center transition-transform duration-300 group-hover:scale-105"
                style={{ clipPath: 'polygon(50% 6%, 94% 88%, 6% 88%)' }}
              >
                <img src={unit.logo} alt={unit.kode} className="h-full w-full object-contain" />
              </div>
            ) : (
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#1A284F]/15 bg-[#1A284F]/10 transition-transform duration-300 group-hover:scale-105">
                <Building2 className="h-6 w-6 text-[#1A284F]" />
              </div>
            )}
            <div className="text-xs font-bold uppercase leading-snug tracking-wide text-[#1A284F]">
              {unit.unit}
            </div>
            <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700/80">
              <Building2 className="h-3 w-3" />
              <span>{unit.kode}</span>
            </div>
          </motion.button>
        ))}
      </div>
    </motion.div>
  )
}
