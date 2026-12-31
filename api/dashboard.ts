import dashboard from './_handlers/dashboard/dashboard'
import audit from './_handlers/dashboard/audit'
import notifikasi from './_handlers/dashboard/notifikasi'
import { buatRouter } from './_lib/router'

/**
 * Serverless Function gabungan — Dashboard & audit trail.
 * Proses dibedakan lewat query parameter `action`:
 *   GET              /api/dashboard?action=dashboard
 *   GET              /api/dashboard?action=audit
 *   GET              /api/dashboard?action=notifikasi
 */
export default buatRouter('dashboard', {
  dashboard,
  audit,
  notifikasi,
})
