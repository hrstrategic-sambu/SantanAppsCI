import { useState } from 'react'
import { toast } from 'sonner'
import { simpanCharter, type CharterData, type PayloadCharter } from '@/app/api/charter'

/** State + validasi + simpan Project Charter (FR-CHT-001, E-CHT-001). */
export function useFormCharter(ideaCode: string, charter: CharterData | null, onTersimpan: () => void) {
  const [businessCase, setBusinessCase] = useState(charter?.business_case ?? '')
  const [peluang, setPeluang] = useState(charter?.peluang_masalah ?? '')
  const [goal, setGoal] = useState(charter?.goal_statement ?? '')
  const [scope, setScope] = useState(charter?.project_scope ?? '')
  const [targetSelesai, setTargetSelesai] = useState(charter?.target_selesai ?? '')
  const [targetMulai, setTargetMulai] = useState(charter?.target_mulai ?? '')
  const [milestone, setMilestone] = useState(charter?.milestone ?? '')
  const [linkPresentasi, setLinkPresentasi] = useState(charter?.link_presentasi ?? '')
  const [memproses, setMemproses] = useState(false)
  const [galat, setGalat] = useState('')

  const kirim = async () => {
    setGalat('')
    const kosong = [
      !businessCase.trim() ? 'Business Case' : '',
      !peluang.trim() ? 'Peluang / Masalah' : '',
      !goal.trim() ? 'Goal Statement' : '',
      !scope.trim() ? 'Project Scope' : '',
      !targetSelesai ? 'Target Selesai' : '',
    ].filter(Boolean)
    if (kosong.length > 0) {
      setGalat(`Kolom wajib kosong: ${kosong.join(', ')} (E-CHT-001)`)
      return
    }
    if (targetMulai && targetMulai > targetSelesai) {
      setGalat('Target mulai harus sebelum/sama dengan target selesai.')
      return
    }
    const payload: PayloadCharter = {
      business_case: businessCase.trim(),
      peluang_masalah: peluang.trim(),
      goal_statement: goal.trim(),
      project_scope: scope.trim(),
      target_selesai: targetSelesai,
      target_mulai: targetMulai || undefined,
      milestone: milestone.trim() || undefined,
      link_presentasi: linkPresentasi.trim() || undefined,
    }
    setMemproses(true)
    const res = await simpanCharter(ideaCode, payload)
    if (res.ok) {
      toast.success(`Charter ${ideaCode} tersimpan (versi ${res.data.versi})`)
      onTersimpan()
    } else if (res.offline) {
      setGalat('Server /api belum aktif — charter belum tersimpan.')
    } else {
      setGalat(`${res.kode}: ${res.pesan}`)
    }
    setMemproses(false)
  }

  return {
    businessCase,
    setBusinessCase,
    peluang,
    setPeluang,
    goal,
    setGoal,
    scope,
    setScope,
    targetSelesai,
    setTargetSelesai,
    targetMulai,
    setTargetMulai,
    milestone,
    setMilestone,
    linkPresentasi,
    setLinkPresentasi,
    memproses,
    galat,
    kirim,
  }
}
