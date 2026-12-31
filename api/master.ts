import karyawan from './_handlers/master/karyawan'
import unggah from './_handlers/master/unggah'
import unggahGagal from './_handlers/master/unggah-gagal'
import kpi from './_handlers/master/kpi'
import kpiUbah from './_handlers/master/kpi-ubah'
import pengaturan from './_handlers/master/pengaturan'
import pengaturanUbah from './_handlers/master/pengaturan-ubah'
import peran from './_handlers/master/peran'
import { buatRouter } from './_lib/router'

/**
 * Serverless Function gabungan — Master data, pengaturan sistem & akses peran.
 * Proses dibedakan lewat query parameter `action`:
 *   GET              /api/master?action=karyawan
 *   POST             /api/master?action=unggah
 *   GET              /api/master?action=unggah-gagal&id=…
 *   GET              /api/master?action=kpi
 *   PATCH            /api/master?action=kpi-ubah&kode=…
 *   GET              /api/master?action=pengaturan
 *   PATCH            /api/master?action=pengaturan-ubah&kunci=…
 *   GET, POST, PATCH /api/master?action=peran
 */
export default buatRouter('master', {
  karyawan,
  unggah,
  'unggah-gagal': unggahGagal,
  kpi,
  'kpi-ubah': kpiUbah,
  pengaturan,
  'pengaturan-ubah': pengaturanUbah,
  peran,
})
