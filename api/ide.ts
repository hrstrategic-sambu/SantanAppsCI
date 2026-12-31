import ide from './_handlers/ide/ide'
import status from './_handlers/ide/status'
import antreanNilai from './_handlers/ide/antrean-nilai'
import rincian from './_handlers/ide/rincian'
import nilai from './_handlers/ide/nilai'
import { buatRouter } from './_lib/router'

/**
 * Serverless Function gabungan — Ideation & penilaian ide.
 * Proses dibedakan lewat query parameter `action`:
 *   GET, POST        /api/ide?action=ide
 *   GET              /api/ide?action=status
 *   GET              /api/ide?action=antrean-nilai
 *   GET              /api/ide?action=rincian&idea_code=…
 *   POST             /api/ide?action=nilai&idea_code=…
 */
export default buatRouter('ide', {
  ide,
  status,
  'antrean-nilai': antreanNilai,
  rincian,
  nilai,
})
