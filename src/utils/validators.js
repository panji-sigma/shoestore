export const PHONE_RE = /^(\+62|62|0)8[0-9]{7,12}$/
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export function validateImageFile(file) {
  if (!IMAGE_TYPES.includes(file.type)) {
    return `Format "${file.name}" tidak didukung. Gunakan JPG, PNG, atau WebP.`
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `"${file.name}" berukuran ${(file.size / 1024 / 1024).toFixed(1)} MB. Maksimal 2 MB.`
  }
  return null
}

export function validateRegister({ fullName, email, phone, password }) {
  const e = {}
  if (!fullName || fullName.trim().length < 2) e.fullName = 'Nama minimal 2 karakter'
  if (!EMAIL_RE.test(email || '')) e.email = 'Format email tidak valid'
  if (phone && !PHONE_RE.test(phone.trim())) e.phone = 'Nomor telepon tidak valid (contoh: 081234567890)'
  if (!password || password.length < 8) e.password = 'Password minimal 8 karakter'
  return e
}

export function validateCheckout({ name, phone, address }) {
  const e = {}
  if (!name || name.trim().length < 2) e.name = 'Nama penerima minimal 2 karakter'
  if (!PHONE_RE.test((phone || '').trim())) e.phone = 'Nomor telepon tidak valid (contoh: 081234567890)'
  if (!address || address.trim().length < 10) e.address = 'Alamat minimal 10 karakter'
  return e
}

export function validateProfile({ full_name, phone, address }) {
  const e = {}
  if (!full_name || full_name.trim().length < 2) e.full_name = 'Nama minimal 2 karakter'
  if (phone && !PHONE_RE.test(phone.trim())) e.phone = 'Nomor telepon tidak valid'
  if (address && address.length > 500) e.address = 'Alamat maksimal 500 karakter'
  return e
}

export function validateProduct(form) {
  const e = {}
  if (!form.name || form.name.trim().length < 2) e.name = 'Nama produk minimal 2 karakter'
  const price = Number(form.price)
  if (form.price === '' || Number.isNaN(price) || price < 0) e.price = 'Harga harus berupa angka ≥ 0'
  if (!form.category_id) e.category_id = 'Pilih kategori'
  if ((form.description || '').length > 4000) e.description = 'Deskripsi maksimal 4000 karakter'

  const seen = new Set()
  const vErr = []
  form.variants.forEach((v, i) => {
    const size = String(v.size || '').trim()
    const stock = Number(v.stock)
    if (!size) vErr.push(`Varian #${i + 1}: ukuran wajib diisi`)
    else if (size.length > 10) vErr.push(`Varian #${i + 1}: ukuran terlalu panjang`)
    if (!Number.isInteger(stock) || stock < 0) vErr.push(`Varian #${i + 1}: stok harus bilangan bulat ≥ 0`)
    const key = `${size.toLowerCase()}|${String(v.color || '').trim().toLowerCase()}`
    if (seen.has(key)) vErr.push(`Varian #${i + 1}: kombinasi ukuran & warna duplikat`)
    seen.add(key)
  })
  if (form.variants.length === 0) vErr.push('Tambahkan minimal satu varian ukuran')
  if (vErr.length) e.variants = vErr
  return e
}
