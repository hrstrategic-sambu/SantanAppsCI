import charter from './_handlers/charter/charter'
import presentasi from './_handlers/charter/presentasi'
import penilaianAkhir from './_handlers/charter/penilaian-akhir'
import beritaAcara from './_handlers/charter/berita-acara'
import kriteria from './_handlers/charter/kriteria'
import kriteriaAkhir from './_handlers/charter/kriteria-akhir'
import { buatRouter } from './_lib/router'

/**
 * Serverless Function gabungan — Charter, presentasi, penilaian akhir, berita acara & kriteria.
 * Proses dibedakan lewat query parameter `action`:
 *   GET, POST        /api/charter?action=charter&idea_code=…
 *   POST             /api/charter?action=presentasi&idea_code=…
 *   GET, POST        /api/charter?action=penilaian-akhir&idea_code=…
 *   GET, POST        /api/charter?action=berita-acara&sesi_id=…
 *   GET              /api/charter?action=kriteria
 *   POST             /api/charter?action=kriteria-akhir
 */
export default buatRouter('charter', {
  charter,
  presentasi,
  'penilaian-akhir': penilaianAkhir,
  'berita-acara': beritaAcara,
  kriteria,
  'kriteria-akhir': kriteriaAkhir,
})
