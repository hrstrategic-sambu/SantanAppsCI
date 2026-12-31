import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { nilaiIde, rincianNilai, type HasilNilai, type PayloadNilai, type RincianNilai } from '@/app/api/penilaian'
import { AMBANG_REVISI, hitungNilaiLokal, rekomendasiLokal } from '@/app/pages/penilaian/konstanta'

const KOLOM_CATATAN: Record<string, string> = {
  PROBLEM_DEFINITION: 'catatan_problem_definition',
  IMPACT_SCOPE: 'catatan_impact_scope',
  ROI_SEDERHANA: 'catatan_roi',
}

/** State + logika layar Penilaian Ideation (FR-IDE-005): muat rincian, gate, skor, hitung, kirim. */
export function usePenilaianForm(ideaCode: string, onSelesai: () => void) {
  const [rincian, setRincian] = useState<RincianNilai | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [galat, setGalat] = useState('')
  const [jawaban, setJawaban] = useState<Record<string, boolean | undefined>>({})
  const [catatanGate, setCatatanGate] = useState<Record<string, string>>({})
  const [skor, setSkor] = useState<Record<string, number | undefined>>({})
  const [catatanSkor, setCatatanSkor] = useState<Record<string, string>>({})
  const [kategori, setKategori] = useState('')
  const [memproses, setMemproses] = useState(false)
  const [hasil, setHasil] = useState<HasilNilai | null>(null)

  useEffect(() => {
    let batal = false
    setMemuat(true)
    setGalat('')
    void rincianNilai(ideaCode).then((res) => {
      if (batal) return
      if (!res.ok) {
        setGalat(res.offline ? 'Server /api belum aktif.' : `${res.kode}: ${res.pesan}`)
        setMemuat(false)
        return
      }
      const d = res.data
      setRincian(d)
      const j: Record<string, boolean | undefined> = {}
      const cg: Record<string, string> = {}
      for (const g of d.gate) {
        j[g.kriteria_kode] = g.jawaban
        if (g.catatan) cg[g.kriteria_kode] = g.catatan
      }
      setJawaban(j)
      setCatatanGate(cg)
      const p = d.penilaian
      if (p) {
        setSkor({
          PROBLEM_DEFINITION: p.skor_problem_definition ?? undefined,
          IMPACT_SCOPE: p.skor_impact_scope ?? undefined,
          ROI_SEDERHANA: p.skor_roi ?? undefined,
        })
        setCatatanSkor({
          catatan_problem_definition: p.catatan_problem_definition ?? '',
          catatan_impact_scope: p.catatan_impact_scope ?? '',
          catatan_roi: p.catatan_roi ?? '',
        })
        setKategori(d.ide.kategori_project ?? '')
      }
      setMemuat(false)
    })
    return () => {
      batal = true
    }
  }, [ideaCode])

  const gugur = Object.values(jawaban).some((v) => v === true)

  const nilaiLokal = useMemo(() => {
    if (gugur) return null
    const s1 = skor.PROBLEM_DEFINITION
    const s2 = skor.IMPACT_SCOPE
    const s3 = skor.ROI_SEDERHANA
    if (!s1 || !s2 || !s3) return null
    return hitungNilaiLokal(s1, s2, s3)
  }, [gugur, skor])

  const rekomendasi = nilaiLokal !== null ? rekomendasiLokal(nilaiLokal) : null

  const jawabGate = (kode: string, v: boolean) => {
    setJawaban((j) => ({ ...j, [kode]: v }))
    setGalat('')
  }
  const catatGate = (kode: string, teks: string) => setCatatanGate((c) => ({ ...c, [kode]: teks }))
  const beriSkor = (kode: string, n: number) => {
    setSkor((s) => ({ ...s, [kode]: n }))
    setGalat('')
  }
  const catatSkor = (kode: string, teks: string) => {
    const kolom = KOLOM_CATATAN[kode] ?? 'catatan_roi'
    setCatatanSkor((c) => ({ ...c, [kolom]: teks }))
  }

  const kirim = async () => {
    if (!rincian) return
    const belum = rincian.kriteria_gugur.filter((k) => jawaban[k.kode] === undefined).map((k) => k.nama)
    if (belum.length > 0) {
      setGalat(`Jawab semua kriteria gugur: ${belum.join(', ')}`)
      return
    }
    if (!gugur && nilaiLokal === null) {
      setGalat('Lengkapi skor 1–5 untuk ketiga aspek.')
      return
    }
    if (!gugur && nilaiLokal !== null && nilaiLokal >= AMBANG_REVISI && !kategori) {
      setGalat('Kategori proyek (SS/QCC/QCP) wajib dipilih bila NILAI ≥ 65 (BR-307).')
      return
    }
    setMemproses(true)
    setGalat('')
    const payload: PayloadNilai = {
      gate: rincian.kriteria_gugur.map((k) => ({
        kriteria_kode: k.kode,
        jawaban: jawaban[k.kode] === true,
        catatan: catatanGate[k.kode]?.trim() || undefined,
      })),
    }
    if (!gugur) {
      payload.skor = {
        problem_definition: Number(skor.PROBLEM_DEFINITION),
        impact_scope: Number(skor.IMPACT_SCOPE),
        roi: Number(skor.ROI_SEDERHANA),
        catatan_problem_definition: catatanSkor.catatan_problem_definition?.trim() || undefined,
        catatan_impact_scope: catatanSkor.catatan_impact_scope?.trim() || undefined,
        catatan_roi: catatanSkor.catatan_roi?.trim() || undefined,
      }
      if (kategori) payload.kategori_project = kategori
    }
    const res = await nilaiIde(ideaCode, payload)
    if (res.ok) {
      setHasil(res.data)
      toast.success(`Penilaian ${ideaCode} tersimpan`)
      onSelesai()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — penilaian belum dapat dikirim.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemproses(false)
  }

  return {
    rincian,
    memuat,
    galat,
    jawaban,
    catatanGate,
    skor,
    catatanSkor,
    kategori,
    setKategori,
    memproses,
    hasil,
    gugur,
    nilaiLokal,
    rekomendasi,
    jawabGate,
    catatGate,
    beriSkor,
    catatSkor,
    kirim,
  }
}
