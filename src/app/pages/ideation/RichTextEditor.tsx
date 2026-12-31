import { useEffect, useRef } from 'react'
import { Bold, IndentDecrease, IndentIncrease, Italic, List, ListOrdered, Underline } from 'lucide-react'
import { cn } from '@/app/utils/cn'

interface Props {
  id?: string
  value: string
  onChange: (html: string) => void
  placeholder?: string
  minHeightClass?: string
}

/**
 * Editor teks ringkas: Bold, Italic, Underline, Numbered List, Bullet List,
 * serta Indent/Outdent agar bullet dapat berada di bawah angka dan angka berikutnya tetap berurut.
 */
export default function RichTextEditor({
  id,
  value,
  onChange,
  placeholder,
  minHeightClass = 'min-h-[96px]',
}: Props) {
  const editorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = editorRef.current
    if (!el) return
    if (el.innerHTML !== value) {
      el.innerHTML = value
    }
  }, [value])

  const jalankan = (command: string) => {
    const el = editorRef.current
    if (!el) return
    el.focus()
    document.execCommand(command, false)
    onChange(el.innerHTML)
  }

  const tombol = [
    { icon: Bold, label: 'Tebal (Bold)', cmd: 'bold' },
    { icon: Italic, label: 'Miring (Italic)', cmd: 'italic' },
    { icon: Underline, label: 'Garis bawah (Underline)', cmd: 'underline' },
    { icon: ListOrdered, label: 'Daftar angka', cmd: 'insertOrderedList' },
    { icon: List, label: 'Daftar bullet', cmd: 'insertUnorderedList' },
    { icon: IndentIncrease, label: 'Masuk level (bullet di bawah angka)', cmd: 'indent' },
    { icon: IndentDecrease, label: 'Keluar level', cmd: 'outdent' },
  ]

  const kosong = !value || value.replace(/<[^>]*>/g, '').trim().length === 0

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#f3f3f5] transition-colors focus-within:border-[#1A284F] focus-within:bg-white">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-200/80 bg-white/80 px-2 py-1.5">
        {tombol.map((t) => {
          const Ikon = t.icon
          return (
            <button
              key={t.cmd}
              type="button"
              title={t.label}
              aria-label={t.label}
              onMouseDown={(e) => {
                e.preventDefault()
                jalankan(t.cmd)
              }}
              className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-[#EDF3F7] hover:text-[#1A284F]"
            >
              <Ikon className="h-3.5 w-3.5" />
            </button>
          )
        })}
      </div>
      <div className="relative">
        {kosong && placeholder && (
          <span className="pointer-events-none absolute left-4 top-2.5 select-none text-sm text-slate-400">
            {placeholder}
          </span>
        )}
        <div
          id={id}
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => onChange(e.currentTarget.innerHTML)}
          onKeyDown={(e) => {
            if (e.key === 'Tab') {
              e.preventDefault()
              jalankan(e.shiftKey ? 'outdent' : 'indent')
            }
          }}
          className={cn(
            'px-4 py-2.5 text-sm text-slate-800 outline-none',
            '[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-0.5',
            '[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-0.5',
            '[&_ol_ul]:list-disc [&_ul_ol]:list-decimal',
            minHeightClass,
          )}
        />
      </div>
    </div>
  )
}
