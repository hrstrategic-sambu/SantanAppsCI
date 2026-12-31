import implementasi from './_handlers/implementasi/implementasi'
import detail from './_handlers/implementasi/detail'
import status from './_handlers/implementasi/status'
import tim from './_handlers/implementasi/tim'
import { buatRouter } from './_lib/router'

/**
 * Serverless Function gabungan — Implementasi / tindak lanjut.
 * Proses dibedakan lewat query parameter `action`:
 *   GET              /api/implementasi?action=implementasi
 *   GET              /api/implementasi?action=detail&idea_code=…
 *   POST             /api/implementasi?action=status&idea_code=…
 *   POST             /api/implementasi?action=tim&idea_code=…
 */
export default buatRouter('implementasi', {
  implementasi,
  detail,
  status,
  tim,
})
