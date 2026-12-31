import sesi from './_handlers/sesi/sesi'
import detail from './_handlers/sesi/detail'
import status from './_handlers/sesi/status'
import panelis from './_handlers/sesi/panelis'
import nilai from './_handlers/sesi/nilai'
import { buatRouter } from './_lib/router'

/**
 * Serverless Function gabungan — Sesi panelis.
 * Proses dibedakan lewat query parameter `action`:
 *   GET, POST        /api/sesi?action=sesi
 *   GET              /api/sesi?action=detail&id=…
 *   POST             /api/sesi?action=status&id=…
 *   POST             /api/sesi?action=panelis&id=…
 *   POST             /api/sesi?action=nilai&id=…
 */
export default buatRouter('sesi', {
  sesi,
  detail,
  status,
  panelis,
  nilai,
})
