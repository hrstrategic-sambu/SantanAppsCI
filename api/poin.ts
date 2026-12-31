import saldo from './_handlers/poin/saldo'
import buku from './_handlers/poin/buku'
import hadiah from './_handlers/poin/hadiah'
import tukar from './_handlers/poin/tukar'
import penukaran from './_handlers/poin/penukaran'
import penukaranStatus from './_handlers/poin/penukaran-status'
import koreksi from './_handlers/poin/koreksi'
import tertinggal from './_handlers/poin/tertinggal'
import terapkan from './_handlers/poin/terapkan'
import standar from './_handlers/poin/standar'
import standarUbah from './_handlers/poin/standar-ubah'
import { buatRouter } from './_lib/router'

/**
 * Serverless Function gabungan — Poin, hadiah & penukaran.
 * Proses dibedakan lewat query parameter `action`:
 *   GET              /api/poin?action=saldo
 *   GET              /api/poin?action=buku
 *   GET, POST        /api/poin?action=hadiah
 *   POST             /api/poin?action=tukar
 *   GET              /api/poin?action=penukaran
 *   POST             /api/poin?action=penukaran-status
 *   POST             /api/poin?action=koreksi
 *   GET, POST        /api/poin?action=tertinggal
 *   POST             /api/poin?action=terapkan
 *   GET              /api/poin?action=standar
 *   PATCH            /api/poin?action=standar-ubah&kunci=…
 */
export default buatRouter('poin', {
  saldo,
  buku,
  hadiah,
  tukar,
  penukaran,
  'penukaran-status': penukaranStatus,
  koreksi,
  tertinggal,
  terapkan,
  standar,
  'standar-ubah': standarUbah,
})
