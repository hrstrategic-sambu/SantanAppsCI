import { useMemo } from 'react'
import { cn } from '@/app/utils/cn'

const TAG_DIIZINKAN = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'OL', 'UL', 'LI', 'BR', 'P', 'DIV', 'SPAN'])
const TAG_DIBUANG = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'SVG', 'MATH', 'TEMPLATE'])

/** Sanitasi HTML hasil RichTextEditor: hanya format dasar, semua atribut dibuang. */
function sanitasi(html: string): string {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
  const akar = doc.body.firstElementChild
  if (!akar) return ''
  const bersihkan = (el: Element) => {
    for (const anak of Array.from(el.children)) {
      if (TAG_DIBUANG.has(anak.tagName)) {
        anak.remove()
        continue
      }
      bersihkan(anak)
      if (!TAG_DIIZINKAN.has(anak.tagName)) {
        anak.replaceWith(...Array.from(anak.childNodes))
        continue
      }
      for (const atribut of Array.from(anak.attributes)) anak.removeAttribute(atribut.name)
    }
  }
  bersihkan(akar)
  return akar.innerHTML
}

/** Menampilkan teks rich-text (bold/italic/underline/daftar) secara aman; teks polos lama tetap didukung. */
export default function RichTextView({ html, className }: { html: string | null | undefined; className?: string }) {
  const isi = html ?? ''
  const aman = useMemo(() => (/<[a-z][\s\S]*>/i.test(isi) ? sanitasi(isi) : null), [isi])
  if (aman === null) return <div className={cn('whitespace-pre-line', className)}>{isi || '—'}</div>
  return (
    <div
      className={cn(
        '[&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol_ul]:list-disc [&_ul_ol]:list-decimal',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: aman }}
    />
  )
}
