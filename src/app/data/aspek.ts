/** 8 aspek QCDSMPEI (BR-301) — nilai enum database + label + warna seri SANTAN (tanpa ungu/pink). */
export interface AspekQcdsmpei {
  kode: string
  label: string
  warna: string
}

export const ASPEK_QCDSMPEI: AspekQcdsmpei[] = [
  { kode: 'QUALITY', label: 'Quality', warna: '#2F5597' },
  { kode: 'COST', label: 'Cost', warna: '#248277' },
  { kode: 'DELIVERY', label: 'Delivery', warna: '#2378A6' },
  { kode: 'SAFETY', label: 'Safety', warna: '#C07A28' },
  { kode: 'MORALE', label: 'Morale', warna: '#C76332' },
  { kode: 'PRODUCTIVITY', label: 'Productivity', warna: '#5B8731' },
  { kode: 'ENVIRONMENT', label: 'Environment', warna: '#EA9942' },
  { kode: 'IMAGE', label: 'Image', warna: '#475569' },
]

export function labelAspek(kode: string | null | undefined): string {
  return ASPEK_QCDSMPEI.find((a) => a.kode === kode)?.label ?? kode ?? '—'
}
