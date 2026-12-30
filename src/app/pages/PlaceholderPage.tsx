import { useLang } from '@/app/context/LangContext'

/** Halaman sementara untuk modul yang belum diimplementasikan (Batch berikutnya). */
export default function PlaceholderPage({
  judulKey,
  sub,
  publik = false,
}: {
  judulKey: string
  sub?: string
  publik?: boolean
}) {
  const { t } = useLang()

  const isi = (
    <div className="pa-card-motion mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold text-[#1A284F]">{t(judulKey)}</h1>
      <p className="mt-1 text-sm text-slate-500">{sub ?? t('umum.segera')}</p>
      {publik && (
        <p className="mt-4">
          <a href="/login" className="text-xs font-semibold text-[#2F5597] hover:underline">
            ← {t('login.masuk')}
          </a>
        </p>
      )}
    </div>
  )

  if (!publik) return isi
  return <div className="flex min-h-screen items-center justify-center bg-white p-6">{isi}</div>
}
