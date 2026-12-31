import dashboard from './_handlers/dashboard/dashboard'
import audit from './_handlers/dashboard/audit'
import { buatRouter } from './_lib/router'

/**
 * Serverless Function gabungan — Dashboard & audit trail.
 * Proses dibedakan lewat query parameter `action`:
 *   GET              /api/dashboard?action=dashboard
 *   GET              /api/dashboard?action=audit
 */
export default buatRouter('dashboard', {
  dashboard,
  audit,
})
