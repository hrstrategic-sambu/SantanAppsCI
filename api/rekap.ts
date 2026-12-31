import rekap from './_handlers/rekap/rekap'
import hitung from './_handlers/rekap/hitung'
import final from './_handlers/rekap/final'
import ekspor from './_handlers/rekap/ekspor'
import kirim from './_handlers/rekap/kirim'
import kirimStatus from './_handlers/rekap/kirim-status'
import { buatRouter } from './_lib/router'

/**
 * Serverless Function gabungan — Rekap capaian, ekspor & kirim POJS.
 * Proses dibedakan lewat query parameter `action`:
 *   GET              /api/rekap?action=rekap
 *   POST             /api/rekap?action=hitung
 *   POST             /api/rekap?action=final
 *   POST             /api/rekap?action=ekspor
 *   GET, POST        /api/rekap?action=kirim
 *   POST             /api/rekap?action=kirim-status
 */
export default buatRouter('rekap', {
  rekap,
  hitung,
  final,
  ekspor,
  kirim,
  'kirim-status': kirimStatus,
})
