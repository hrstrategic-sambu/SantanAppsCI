import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Eye, FileText, Trash2, Upload, X } from 'lucide-react'

export interface LampiranItem {
  id: string
  file: File
  url: string
  isPdf: boolean
}

const MAX_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf']

function formatUkuran(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function LampiranUpload({
  items,
  onChange,
}: {
  items: LampiranItem[]
  onChange: (next: LampiranItem[]) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [galat, setGalat] = useState('')
  const [preview, setPreview] = useState<LampiranItem | null>(null)

  useEffect(() => {
    if (!preview) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreview(null)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [preview])

  const pilihFile = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    setGalat('')
    const baru: LampiranItem[] = []
    const errorPesan: string[] = []

    for (const file of Array.from(fileList)) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        errorPesan.push(`${file.name}: format harus jpg, png, atau pdf.`)
        continue
      }
      if (file.size > MAX_BYTES) {
        errorPesan.push(`${file.name}: ukuran melebihi 5 MB.`)
        continue
      }
      baru.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        url: URL.createObjectURL(file),
        isPdf: file.type === 'application/pdf',
      })
    }

    if (errorPesan.length > 0) setGalat(errorPesan.join(' '))
    if (baru.length > 0) onChange([...items, ...baru])
    if (inputRef.current) inputRef.current.value = ''
  }

  const hapus = (item: LampiranItem) => {
    URL.revokeObjectURL(item.url)
    onChange(items.filter((i) => i.id !== item.id))
    if (preview?.id === item.id) setPreview(null)
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-sm font-medium text-slate-700">Lampiran dokumentasi</label>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1A284F] transition-colors hover:bg-[#F4F6FC]"
        >
          <Upload className="h-3.5 w-3.5" />
          Unggah Lampiran
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
          multiple
          onChange={(e) => pilihFile(e.target.files)}
          className="hidden"
        />
      </div>

      <p className="text-[11px] text-slate-500">Lampiran dokumentasi (≤ 5 MB: png/jpg/pdf)</p>

      {galat && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {galat}
        </p>
      )}

      {items.length > 0 && (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2"
            >
              {item.isPdf ? (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                  <FileText className="h-5 w-5" />
                </div>
              ) : (
                <img
                  src={item.url}
                  alt={item.file.name}
                  className="h-10 w-10 shrink-0 rounded-lg border border-slate-100 object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-700">{item.file.name}</p>
                <p className="text-[10px] text-slate-400">{formatUkuran(item.file.size)}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreview(item)}
                title="Preview"
                aria-label={`Preview ${item.file.name}`}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-[#F4F6FC] hover:text-[#1A284F]"
              >
                <Eye className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => hapus(item)}
                title="Hapus"
                aria-label={`Hapus ${item.file.name}`}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {preview &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setPreview(null)
            }}
          >
            <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                <p className="truncate text-sm font-semibold text-[#1A284F]">{preview.file.name}</p>
                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  aria-label="Tutup preview"
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-auto bg-slate-50 p-4">
                {preview.isPdf ? (
                  <iframe
                    src={preview.url}
                    title={preview.file.name}
                    className="h-[70vh] w-full rounded-lg border border-slate-200 bg-white"
                  />
                ) : (
                  <img
                    src={preview.url}
                    alt={preview.file.name}
                    className="mx-auto max-h-[70vh] rounded-lg object-contain"
                  />
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
