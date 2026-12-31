import { useCallback, useState } from 'react'
import { buatIde, type HasilBuatIde, type TargetIde } from '@/app/api/ide'
import { bacaSesi } from '@/app/auth/session'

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
  }
}

export function targetTerisi(form: FormIdeasi): TargetIde[] {
  return Object.entries(form.target)
    .map(([aspek, target]) => ({ aspek, target: target.trim() }))
    .filter((t) => t.target.length > 0)
}

/** Validasi per langkah Form Ideation (FR-IDE-001). */
export function validasiLangkah(langkah: number, form: FormIdeasi): string | null {
  if (langkah === 1) return form.nik.trim().length >= 4 ? null : 'ID Karyawan minimal 4 karakter.'
  if (langkah === 2) {
    if (!form.judul.trim()) return 'Judul ide wajib diisi.'
    if (!form.deskripsi_kondisi.trim()) return 'Deskripsi kondisi wajib diisi.'
    if (!form.dampak_masalah.trim()) return 'Dampak masalah wajib diisi.'
    return null
  }
  if (langkah === 3) {
    if (!form.penyebab_akar_masalah.trim()) return 'Penyebab akar masalah wajib diisi.'
    if (!form.usulan_perbaikan.trim()) return 'Usulan perbaikan wajib diisi.'
    const biaya = form.perkiraan_biaya.trim()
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
    setLangkah((l) => Math.min(4, l + 1))
  }, [langkah, form])

  const kembali = useCallback(() => {
    setGalat('')
    setLangkah((l) => Math.max(1, l - 1))
  }, [])

  const kirim = useCallback(async () => {
    for (let l = 1; l <= 4; l += 1) {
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
    const biaya = form.perkiraan_biaya.trim() ? Number(form.perkiraan_biaya) : null
    const res = await buatIde({
      judul: form.judul.trim(),
      scope_area: form.scope_area.trim() || undefined,
      deskripsi_kondisi: form.deskripsi_kondisi.trim(),
      dampak_masalah: form.dampak_masalah.trim(),
      penyebab_akar_masalah: form.penyebab_akar_masalah.trim(),
      usulan_perbaikan: form.usulan_perbaikan.trim(),
      perkiraan_biaya: biaya,
      target: targetTerisi(form),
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
