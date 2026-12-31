import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { detailImplementasi, type DetailImplementasi } from '@/app/api/implementasi'
import RingkasanProyek from '@/app/pages/implementasi/RingkasanProyek'
import TimPanel from '@/app/pages/implementasi/TimPanel'
import FormTransisi from '@/app/pages/implementasi/FormTransisi'
import RiwayatStatus from '@/app/pages/implementasi/RiwayatStatus'

/** Panel detail proyek implementasi: ringkasan, tim (BR-316), transisi status, riwayat & LL. */
export default function PanelDetail({
  ideaCode,
  onKembali,
  onBerubah,
}: {
  ideaCode: string
  onKembali: () => void
  onBerubah: () => void
}) {
  const [detail, setDetail] = useState<DetailImplementasi | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [galat, setGalat] = useState('')
  const [formStatus, setFormStatus] = useState(false)

  const muat = useCallback(async () => {
    setMemuat(true)
    setGalat('')
    const res = await detailImplementasi(ideaCode)
    if (res.ok) {
      setDetail(res.data)
      setMemuat(false)
      return
    }
    setGalat(res.offline ? 'Server /api belum aktif.' : `${res.kode}: ${res.pesan}`)
    setMemuat(false)
  }, [ideaCode])

  useEffect(() => {
    void muat()
  }, [muat])

  if (memuat && !detail) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
        Memuat detail proyek…
      </div>
    )
  }
  if (!detail) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-800">
        {galat || 'Detail proyek tidak tersedia.'}
        <button type="button" onClick={onKembali} className="ml-2 font-semibold underline">
          Kembali ke papan
        </button>
      </div>
    )
  }

  const ide = detail.ide

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onKembali}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#1A284F]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke papan
        </button>
        <button
          type="button"
          onClick={() => void muat()}
          disabled={memuat}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-[#F4F6FC] hover:text-[#1A284F] disabled:opacity-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Muat ulang
        </button>
      </div>

      <RingkasanProyek detail={detail} />

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h3 className="mb-3 text-sm font-bold text-[#1A284F]">Tim proyek (BR-316)</h3>
        <TimPanel
          ideaCode={ide.idea_code}
          tim={detail.tim}
          gerbang={detail.gerbang_tim}
          onBerubah={() => {
            void muat()
            onBerubah()
          }}
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#1A284F]">Ubah status tindak lanjut</h3>
          <button
            type="button"
            onClick={() => setFormStatus((v) => !v)}
            className="rounded-xl bg-[#1A284F] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#131d3b]"
          >
            {formStatus ? 'Tutup form' : 'Ubah Status'}
          </button>
        </div>
        {formStatus ? (
          <FormTransisi
            ideaCode={ide.idea_code}
            dari={ide.status}
            onBatal={() => setFormStatus(false)}
            onSelesai={() => {
              setFormStatus(false)
              void muat()
              onBerubah()
            }}
          />
        ) : (
          <p className="text-[11px] text-slate-500">
            Transisi mengikuti state machine FR-IMP-002: gerbang tim (E-IMP-004), persetujuan panelis QCC/QCP
            (E-IMP-005), kendala untuk DITUNDA (BR-313), Lesson Learned untuk DITUTUP (BR-314).
          </p>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-bold text-[#1A284F]">Riwayat status &amp; Lesson Learned</h3>
        <RiwayatStatus riwayat={detail.riwayat} lessonsLearned={detail.lessons_learned} />
      </section>
    </div>
  )
}
