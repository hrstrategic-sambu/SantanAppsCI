import { useEffect, useRef, useState } from 'react'
import { HelpCircle } from 'lucide-react'

const PESAN_TOOLTIP = 'Silahkan hubungi HR atau tim CI untuk reset password Anda'

/**
 * Tautan "Lupa Password" dengan tooltip yang muncul saat cursor diarahkan (hover/focus)
 * atau saat tombol diklik.
 */
export default function LupaPasswordTooltip() {
  const [hover, setHover] = useState(false)
  const [diklik, setDiklik] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!diklik) return
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setDiklik(false)
      }
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [diklik])

  const tampil = hover || diklik

  return (
    <div
      ref={ref}
      className="relative inline-flex items-center"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <button
        type="button"
        onClick={() => setDiklik((v) => !v)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        aria-expanded={tampil}
        className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] transition-colors hover:text-[#3730A3] hover:underline"
      >
        <HelpCircle className="h-3.5 w-3.5" />
        Lupa Password
      </button>

      {tampil && (
        <div
          role="tooltip"
          className="absolute bottom-full right-0 z-50 mb-2 w-60 rounded-xl bg-[#1A284F] px-3 py-2 text-[11px] leading-relaxed text-white shadow-lg"
        >
          {PESAN_TOOLTIP}
          <span className="absolute -bottom-1 right-4 h-2 w-2 rotate-45 bg-[#1A284F]" />
        </div>
      )}
    </div>
  )
}
