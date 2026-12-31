/**
 * Klien `/api` umum untuk halaman SANTAN.
 * Mengembalikan union: sukses · offline (balasan bukan JSON — mis. preview statis tanpa /api) · galat server.
 */
export type HasilApi<T> =
  | { ok: true; data: T }
  | { ok: false; offline: true }
  | { ok: false; offline?: false; kode: string; pesan: string; detail?: Record<string, unknown> }

export async function panggilApi<T>(url: string, init?: RequestInit): Promise<HasilApi<T>> {
  try {
    const res = await fetch(url, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      ...init,
    })
    const tipe = res.headers.get('content-type') ?? ''
    if (!tipe.includes('application/json')) return { ok: false, offline: true }
    const data = (await res.json()) as Record<string, unknown>
    if (!res.ok) {
      const err = (data.error ?? {}) as { kode?: string; pesan?: string; detail?: Record<string, unknown> }
      return {
        ok: false,
        kode: err.kode ?? 'E-SRV-001',
        pesan: err.pesan ?? 'Permintaan ditolak server',
        detail: err.detail,
      }
    }
    return { ok: true, data: data as T }
  } catch {
    return { ok: false, offline: true }
  }
}

/** Susun query string dari objek (nilai kosong diabaikan). */
export function kueriString(parameter: Record<string, string | number | undefined | null>): string {
  const bagian = Object.entries(parameter)
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
  return bagian.length > 0 ? `?${bagian.join('&')}` : ''
}

/**
 * URL Serverless Function gabungan: `/api/{fungsi}?action={action}&...`.
 * Parameter path lama (mis. `idea_code`, `id`, `kunci`) dikirim sebagai query.
 */
export function apiUrl(
  fungsi: string,
  action: string,
  parameter: Record<string, string | number | undefined | null> = {},
): string {
  return `/api/${fungsi}${kueriString({ action, ...parameter })}`
}

/** Baca berkas menjadi base64 (tanpa prefiks data URL). */
export function berkasKeBase64(berkas: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const pembaca = new FileReader()
    pembaca.onerror = () => reject(new Error('Berkas tidak dapat dibaca'))
    pembaca.onload = () => {
      const hasil = String(pembaca.result ?? '')
      const koma = hasil.indexOf(',')
      resolve(koma >= 0 ? hasil.slice(koma + 1) : hasil)
    }
    pembaca.readAsDataURL(berkas)
  })
}
