import profil from './_handlers/auth/profil'
import login from './_handlers/auth/login'
import logout from './_handlers/auth/logout'
import sesi from './_handlers/auth/sesi'
import gantiPassword from './_handlers/auth/ganti-password'
import resetPassword from './_handlers/auth/reset-password'
import { buatRouter } from './_lib/router'

/**
 * Serverless Function gabungan — Autentikasi & sesi pengguna.
 * Proses dibedakan lewat query parameter `action`:
 *   POST             /api/auth?action=login
 *   POST             /api/auth?action=logout
 *   GET, POST        /api/auth?action=profil
 *   GET              /api/auth?action=sesi
 *   POST             /api/auth?action=ganti-password
 *   POST             /api/auth?action=reset-password
 */
export default buatRouter('auth', {
  login,
  logout,
  sesi,
  profil,
  'ganti-password': gantiPassword,
  'reset-password': resetPassword,
})
