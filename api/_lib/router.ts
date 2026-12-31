import type { VercelRequest, VercelResponse } from '@vercel/node'
import { kirimGalat, kueri } from './http'

export type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void> | void

/**
 * Router untuk Serverless Function gabungan: memilih handler berdasarkan `?action=`.
 * Parameter path lama (mis. `idea_code`, `id`, `kunci`) dikirim sebagai query biasa
 * dan tetap dibaca handler lewat `kueri(req, nama)`.
 */
export function buatRouter(fungsi: string, rute: Record<string, Handler>) {
  return async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
    const action = (kueri(req, 'action') ?? '').trim()
    if (!action || !Object.hasOwn(rute, action)) {
      kirimGalat(
        res,
        'E-VAL-001',
        { action: action || null, action_tersedia: Object.keys(rute) },
        action
          ? `Action "${action}" tidak tersedia pada /api/${fungsi}`
          : `Parameter action wajib diisi pada /api/${fungsi}`,
      )
      return
    }
    await rute[action](req, res)
  }
}
