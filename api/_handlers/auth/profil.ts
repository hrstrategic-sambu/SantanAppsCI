import type { VercelRequest, VercelResponse } from '@vercel/node'
import { wajibSesi } from '../../_lib/auth'
import { badan, kirimGalat, kirimJson, tolakMetode } from '../../_lib/http'
import { db } from '../../_lib/supabase'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') return tolakMetode(res, ['GET', 'POST'])
  const sesi = await wajibSesi(req, res)
  if (!sesi) return
  res.setHeader('Cache-Control', 'no-store')
  const tabel = db().from('master_karyawan')
  const kolom = 'nama, jabatan, divisi, departemen, role, foto_profil'
  let q = tabel.select(kolom).eq('id_karyawan', sesi.id_karyawan)
  if (req.method === 'POST') {
    const foto = badan(req).foto_profil
    if (typeof foto !== 'string' || foto.length > 350000 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(foto)) {
      return kirimGalat(res, 'E-VAL-001', { field: 'foto_profil' }, 'Foto JPEG tidak valid atau terlalu besar.')
    }
    q = tabel.update({ foto_profil: foto }).eq('id_karyawan', sesi.id_karyawan).select(kolom)
  }
  const { data, error } = await q.single()
  if (error) return kirimGalat(res, 'E-SRV-001')
  kirimJson(res, 200, data)
}
