export const rupiah = (n) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(n) || 0)

const TZ = 'Asia/Jakarta'

export const dateTime = (d) =>
  d
    ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: TZ }).format(new Date(d))
    : '-'

export const dateOnly = (d) =>
  d ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: TZ }).format(new Date(d)) : '-'

export const shortDate = (d) =>
  d ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(new Date(d)) : ''

export const monthLabel = (d) =>
  d ? new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(d)) : ''

// YYYY-MM-DD dari Date (zona waktu lokal browser)
export const toISODate = (date) => {
  const d = new Date(date)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export const daysAgo = (n) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return toISODate(d)
}

export const slugify = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
    .slice(0, 80)

export const ORDER_STATUS = {
  pending: { label: 'Pending', cls: 'bg-amber-100 text-amber-800' },
  diproses: { label: 'Diproses', cls: 'bg-blue-100 text-blue-800' },
  dikirim: { label: 'Dikirim', cls: 'bg-violet-100 text-violet-800' },
  selesai: { label: 'Selesai', cls: 'bg-emerald-100 text-emerald-800' },
  dibatalkan: { label: 'Dibatalkan', cls: 'bg-red-100 text-red-800' },
}
export const ORDER_STATUS_LIST = Object.keys(ORDER_STATUS)

export const PAYMENT_STATUS = {
  pending: { label: 'Belum dibayar', cls: 'bg-amber-100 text-amber-800' },
  paid: { label: 'Lunas', cls: 'bg-emerald-100 text-emerald-800' },
  failed: { label: 'Gagal', cls: 'bg-red-100 text-red-800' },
  refunded: { label: 'Dikembalikan', cls: 'bg-gray-200 text-gray-700' },
}

export const PAYMENT_METHODS = {
  bank_transfer: {
    label: 'Transfer Bank (manual)',
    desc: 'Transfer ke rekening toko. Admin akan mengonfirmasi pembayaran Anda.',
  },
  cod: {
    label: 'Bayar di Tempat (COD)',
    desc: 'Bayar tunai saat pesanan diterima. Admin mengonfirmasi saat pembayaran diterima.',
  },
  simulated: {
    label: 'Pembayaran Simulasi (demo)',
    desc: 'Hanya untuk demonstrasi: langsung dicatat lunas tanpa uang sungguhan.',
  },
}

export const errMsg = (e) => {
  const m = e?.message || (typeof e === 'string' ? e : '')
  return m || 'Terjadi kesalahan. Coba lagi.'
}

export const cx = (...a) => a.filter(Boolean).join(' ')
