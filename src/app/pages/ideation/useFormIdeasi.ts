import { useCallback, useState } from 'react'
import {
  buatIde,
  mintaUrlUnggah,
  unggahKeStorage,
  type DokumentasiIde,
  type HasilBuatIde,
  type TargetIde,
} from '@/app/api/ide'
import { bacaSesi } from '@/app/auth/session'
import type { LampiranItem } from '@/app/pages/ideation/LampiranUpload'

export interface FormIdeasi {
  nik: string
  judul: string
  scope_area: string
  deskripsi_kondisi: string
  dampak_masalah: string
  penyebab_akar_masalah: string
  usulan_perbaikan: string
  perkiraan_biaya: string
  target: Record<string, string>
  lampiran: LampiranItem[]
}

export function formIdeasiAwal(): FormIdeasi {
  const sesi = bacaSesi()
  return {
    nik: sesi?.idKaryawan ?? '',
    judul: '',
    scope_area: '',
    deskripsi_kondisi: '',
    dampak_masalah: '',
    penyebab_akar_masalah: '',
    usulan_perbaikan: '',
    perkiraan_biaya: '',
    target: {},
    lampiran: [],
  }
}

function teksBersih(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .trim()
}

function angkaBersih(nilai: string): string {
  return nilai.replace(/\D/g, '')
}

export function targetTerisi(form: FormIdeasi): TargetIde[] {
  return Object.entries(form.target)
    .map(([aspek, target]) => ({ aspek, target: target.trim() }))
    .filter((t) => t.target.length > 0)
}

/** Validasi per langkah Form Ideation (3 langkah: Masalah, Usulan, Target). */
export function validasiLangkah(langkah: number, form: FormIdeasi): string | null {
  if (langkah === 1) {
    if (!form.judul.trim()) return 'Judul ide wajib diisi.'
    if (!teksBersih(form.deskripsi_kondisi)) return 'Deskripsi kondisi wajib diisi.'
    if (!teksBersih(form.dampak_masalah)) return 'Dampak masalah wajib diisi.'
    return null
  }
  if (langkah === 2) {
    if (!teksBersih(form.penyebab_akar_masalah)) return 'Penyebab akar masalah wajib diisi.'
    if (!teksBersih(form.usulan_perbaikan)) return 'Usulan perbaikan wajib diisi.'
    const biaya = angkaBersih(form.perkiraan_biaya)
    if (biaya && (!Number.isFinite(Number(biaya)) || Number(biaya) < 0)) {
      return 'Perkiraan biaya harus berupa angka ≥ 0.'
    }
    return null
  }
  return targetTerisi(form).length > 0 ? null : 'Pilih minimal 1 aspek QCDSMPEI dan isi targetnya.'
}

/** Status + aksi wizard 4 langkah Form Ideation. */
export function useFormIdeasi() {
  const [form, setForm] = useState<FormIdeasi>(formIdeasiAwal)
  const [langkah, setLangkah] = useState(1)
  const [galat, setGalat] = useState('')
  const [memproses, setMemproses] = useState(false)
  const [hasil, setHasil] = useState<HasilBuatIde | null>(null)
  const [offline, setOffline] = useState(false)

  const ubah = useCallback((patch: Partial<FormIdeasi>) => {
    setForm((f) => ({ ...f, ...patch }))
    setGalat('')
  }, [])

  const ubahTarget = useCallback((aspek: string, target: string) => {
    setForm((f) => ({ ...f, target: { ...f.target, [aspek]: target } }))
    setGalat('')
  }, [])

  const lanjut = useCallback(() => {
    const g = validasiLangkah(langkah, form)
    if (g) {
      setGalat(g)
      return
    }
    setLangkah((l) => Math.min(3, l + 1))
  }, [langkah, form])

  const kembali = useCallback(() => {
    setGalat('')
    setLangkah((l) => Math.max(1, l - 1))
  }, [])

  const kirim = useCallback(async () => {
    for (let l = 1; l <= 3; l += 1) {
      const g = validasiLangkah(l, form)
      if (g) {
        setLangkah(l)
        setGalat(g)
        return
      }
    }
    setMemproses(true)
    setOffline(false)
    setGalat('')

    // Lampiran diunggah langsung ke Storage (signed URL), lalu metadatanya dikirim bersama ide.
    const dokumentasi: DokumentasiIde[] = []
    for (const item of form.lampiran) {
      const izin = await mintaUrlUnggah(item.file)
      if (!izin.ok) {
        setOffline(izin.offline === true)
        setGalat(
          izin.offline
            ? 'Server /api belum aktif — ide belum dapat dikirim.'
            : `Lampiran "${item.file.name}" ditolak: ${izin.pesan}`,
        )
        setMemproses(false)
        return
      }
      if (!(await unggahKeStorage(izin.data.signed_url, item.file))) {
        setGalat(`Lampiran "${item.file.name}" gagal diunggah. Periksa koneksi lalu coba lagi.`)
        setMemproses(false)
        return
      }
      dokumentasi.push({
        path_storage: izin.data.path_storage,
        nama_berkas: item.file.name,
        ukuran_byte: item.file.size,
        tipe_mime: item.file.type,
      })
    }
    const rawBiaya = angkaBersih(form.perkiraan_biaya)
    const biaya = rawBiaya ? Number(rawBiaya) : null
    const res = await buatIde({
      judul: form.judul.trim(),
      scope_area: form.scope_area.trim() || undefined,
      deskripsi_kondisi: form.deskripsi_kondisi.trim(),
      dampak_masalah: form.dampak_masalah.trim(),
      penyebab_akar_masalah: form.penyebab_akar_masalah.trim(),
      usulan_perbaikan: form.usulan_perbaikan.trim(),
      perkiraan_biaya: biaya,
      target: targetTerisi(form),
      dokumentasi,
    })
    if (res.ok) {
      setHasil(res.data)
    } else if (res.offline) {
      setOffline(true)
      setGalat('Server /api belum aktif — ide belum dapat dikirim.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemproses(false)
  }, [form])

  const mulaiLagi = useCallback(() => {
    setForm(formIdeasiAwal())
    setLangkah(1)
    setHasil(null)
    setGalat('')
    setOffline(false)
  }, [])

  return { form, langkah, galat, memproses, hasil, offline, ubah, ubahTarget, lanjut, kembali, kirim, mulaiLagi }
}
