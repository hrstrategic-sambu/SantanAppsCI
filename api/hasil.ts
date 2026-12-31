import laporan from './_handlers/hasil/laporan'
import verifikasi from './_handlers/hasil/verifikasi'
import verifikasiIde from './_handlers/hasil/verifikasi-ide'
import { buatRouter } from './_lib/router'

/**
 * Serverless Function gabungan — Laporan hasil & verifikasi saving.
 * Proses dibedakan lewat query parameter `action`:
 *   GET, POST        /api/hasil?action=laporan&idea_code=…
 *   GET              /api/hasil?action=verifikasi
 *   POST             /api/hasil?action=verifikasi-ide&idea_code=…
 */
export default buatRouter('hasil', {
  laporan,
  verifikasi,
  'verifikasi-ide': verifikasiIde,
})
