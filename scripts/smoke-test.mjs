// Smoke test end-to-end terhadap project Supabase ANDA SENDIRI.
//   npm install && npm run smoke
// Prasyarat: migrasi 001-005 + seed.sql sudah dijalankan, .env terisi,
// SMOKE_ADMIN_EMAIL / SMOKE_ADMIN_PASSWORD = akun yang sudah dipromosikan jadi admin,
// dan "Confirm email" di Supabase Auth dimatikan (agar akun uji langsung aktif).
//
// Skrip membuat 1 akun customer uji + 1 produk uji + 1 pesanan uji, lalu membersihkan
// produk uji. Tidak memakai service_role key.
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_ANON_KEY
const adminEmail = process.env.SMOKE_ADMIN_EMAIL
const adminPass = process.env.SMOKE_ADMIN_PASSWORD
if (!url || !key || url.includes('your-project')) {
  console.error('Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env terlebih dahulu.')
  process.exit(2)
}
if (!adminEmail || !adminPass) {
  console.error('Isi SMOKE_ADMIN_EMAIL dan SMOKE_ADMIN_PASSWORD di .env (akun admin).')
  process.exit(2)
}

const mk = () => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
const results = []
const check = async (name, fn) => {
  try {
    await fn()
    results.push([true, name])
    console.log('  PASS  ' + name)
  } catch (e) {
    results.push([false, name, e.message])
    console.log('  FAIL  ' + name + '\n        -> ' + e.message)
  }
}
const ok = (c, m) => { if (!c) throw new Error(m) }
const noErr = ({ error }) => { if (error) throw new Error(error.message) }

const stamp = Date.now()
const custEmail = `smoke+${stamp}@example.com`
const custPass = 'SmokeTest#12345'
const anon = mk(), cust = mk(), admin = mk()
let productId, variantId, orderId, orderTotal

console.log('\nShoeStore smoke test\n')

await check('1. Registrasi pelanggan (profil terbentuk, role=customer)', async () => {
  const { data, error } = await cust.auth.signUp({ email: custEmail, password: custPass, options: { data: { full_name: 'Smoke Tester', phone: '081234567890' } } })
  if (error) throw new Error(error.message)
  ok(data.session, 'Tidak ada sesi: matikan "Confirm email" di Supabase Auth > Providers > Email untuk menjalankan test ini')
  const { data: p, error: e2 } = await cust.from('profiles').select('role, full_name').eq('id', data.user.id).single()
  if (e2) throw new Error(e2.message)
  ok(p.role === 'customer', 'role bukan customer')
})

await check('2. Login & logout (admin & customer)', async () => {
  noErr(await admin.auth.signInWithPassword({ email: adminEmail, password: adminPass }))
  const t = mk()
  noErr(await t.auth.signInWithPassword({ email: custEmail, password: custPass }))
  noErr(await t.auth.signOut())
})

await check('3a. RLS: anon tidak bisa baca profil/pesanan', async () => {
  const p = await anon.from('profiles').select('id')
  ok(!p.error && p.data.length === 0, 'anon dapat membaca profiles')
  const o = await anon.from('orders').select('id')
  ok(!o.error && o.data.length === 0, 'anon dapat membaca orders')
})
await check('3b. RLS: customer tidak bisa jadi admin / menulis produk / panggil fungsi admin', async () => {
  const { data: u } = await cust.auth.getUser()
  const esc = await cust.from('profiles').update({ role: 'admin' }).eq('id', u.user.id)
  ok(esc.error, 'customer berhasil mengubah role sendiri!')
  const ins = await cust.from('products').insert({ name: 'hack', slug: 'hack-' + stamp, price: 1 })
  ok(ins.error, 'customer berhasil membuat produk!')
  const rpc = await cust.rpc('dashboard_stats')
  ok(rpc.error, 'customer dapat memanggil dashboard_stats!')
  const up = await cust.storage.from('product-images').upload(`products/hack/${stamp}.png`, new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' }))
  ok(up.error, 'customer berhasil upload ke storage!')
})

await check('4. Admin menambah produk + varian (CREATE)', async () => {
  const { data: cat } = await admin.from('categories').select('id').limit(1).single()
  const p = await admin.from('products').insert({ name: 'Produk Uji ' + stamp, slug: 'uji-' + stamp, description: 'uji', price: 123000, category_id: cat?.id }).select('id').single()
  if (p.error) throw new Error(p.error.message)
  productId = p.data.id
  const v = await admin.from('product_variants').insert({ product_id: productId, size: '42', color: 'Uji', stock: 5 }).select('id').single()
  if (v.error) throw new Error(v.error.message)
  variantId = v.data.id
})
await check('5. Admin mengedit produk (UPDATE)', async () => {
  noErr(await admin.from('products').update({ price: 150000 }).eq('id', productId))
  const { data } = await admin.from('products').select('price').eq('id', productId).single()
  ok(Number(data.price) === 150000, 'harga tidak berubah')
})
await check('7. Upload & hapus foto di Supabase Storage (admin)', async () => {
  const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='), (c) => c.charCodeAt(0))
  const path = `products/${productId}/smoke.png`
  const up = await admin.storage.from('product-images').upload(path, new Blob([png], { type: 'image/png' }), { contentType: 'image/png' })
  if (up.error) throw new Error(up.error.message)
  const { data } = admin.storage.from('product-images').getPublicUrl(path)
  const res = await fetch(data.publicUrl)
  ok(res.ok, 'URL publik tidak dapat diakses: ' + res.status)
  const bad = await admin.storage.from('product-images').upload(`products/${productId}/bad.txt`, new Blob(['x'], { type: 'text/plain' }), { contentType: 'text/plain' })
  ok(bad.error, 'file non-gambar seharusnya ditolak')
  noErr(await admin.storage.from('product-images').remove([path]))
})
await check('8. Customer melihat produk dari database', async () => {
  const { data, error } = await anon.from('products').select('id, name').eq('id', productId)
  if (error) throw new Error(error.message)
  ok(data.length === 1, 'produk aktif tidak terlihat publik')
})

await check('9. Customer menambah ke keranjang', async () => {
  const { data: u } = await cust.auth.getUser()
  const c = await cust.from('carts').upsert({ user_id: u.user.id }, { onConflict: 'user_id' }).select('id').single()
  if (c.error) throw new Error(c.error.message)
  noErr(await cust.from('cart_items').insert({ cart_id: c.data.id, variant_id: variantId, quantity: 2 }))
})
await check('10-11. Checkout membuat pesanan; total dihitung server (2 x 150000)', async () => {
  const r = await cust.rpc('place_order', { p_name: 'Smoke Tester', p_phone: '081234567890', p_address: 'Jl. Uji Coba No. 1, Jakarta', p_payment_method: 'bank_transfer', p_notes: null })
  if (r.error) throw new Error(r.error.message)
  orderId = r.data
  const { data } = await cust.from('orders').select('total, status, payment_status').eq('id', orderId).single()
  orderTotal = Number(data.total)
  ok(orderTotal === 300000, 'total salah: ' + orderTotal)
  ok(data.status === 'pending' && data.payment_status === 'pending', 'status awal salah')
})
await check('13a. Stok berkurang setelah checkout (5 -> 3)', async () => {
  const { data } = await admin.from('product_variants').select('stock').eq('id', variantId).single()
  ok(data.stock === 3, 'stok = ' + data.stock)
})
await check('11b. Overselling ditolak (minta 10, stok 3)', async () => {
  const { data: u } = await cust.auth.getUser()
  const { data: c } = await cust.from('carts').select('id').eq('user_id', u.user.id).single()
  noErr(await cust.from('cart_items').insert({ cart_id: c.id, variant_id: variantId, quantity: 10 }))
  const r = await cust.rpc('place_order', { p_name: 'Smoke Tester', p_phone: '081234567890', p_address: 'Jl. Uji Coba No. 1, Jakarta', p_payment_method: 'cod', p_notes: null })
  ok(r.error, 'checkout melebihi stok seharusnya gagal')
  await cust.from('cart_items').delete().eq('cart_id', c.id)
})
await check('12. Admin memperbarui status & mengonfirmasi pembayaran', async () => {
  noErr(await admin.rpc('admin_confirm_payment', { p_order_id: orderId }))
  noErr(await admin.rpc('admin_update_order_status', { p_order_id: orderId, p_status: 'dikirim' }))
  const { data } = await admin.from('orders').select('status, payment_status').eq('id', orderId).single()
  ok(data.status === 'dikirim' && data.payment_status === 'paid', `status=${data.status}, payment=${data.payment_status}`)
  const bad = await cust.rpc('admin_update_order_status', { p_order_id: orderId, p_status: 'selesai' })
  ok(bad.error, 'customer tidak boleh mengubah status')
})
await check('3c. Customer tidak dapat melihat pesanan milik orang lain', async () => {
  const other = mk()
  const e2 = `smoke2+${stamp}@example.com`
  const s = await other.auth.signUp({ email: e2, password: custPass })
  if (s.error || !s.data.session) throw new Error('signup akun kedua gagal')
  const { data } = await other.from('orders').select('id').eq('id', orderId)
  ok(data.length === 0, 'akun lain dapat membaca pesanan!')
})
await check('14. Laporan penjualan (admin) memuat pesanan uji', async () => {
  const today = new Date().toISOString().slice(0, 10)
  const s = await admin.rpc('report_summary', { p_from: today, p_to: today })
  if (s.error) throw new Error(s.error.message)
  ok(Number(s.data.total_sales) >= 300000, 'total_sales tidak memuat pesanan uji')
  const c = await cust.rpc('report_summary', { p_from: today, p_to: today })
  ok(c.error, 'customer tidak boleh memanggil laporan')
})
await check('13b. Pembatalan mengembalikan stok (3 -> 5) lalu hapus pesanan & produk uji (DELETE)', async () => {
  // Pesanan sudah 'dikirim' -> boleh dibatalkan admin; stok kembali
  noErr(await admin.rpc('admin_update_order_status', { p_order_id: orderId, p_status: 'dibatalkan' }))
  const { data } = await admin.from('product_variants').select('stock').eq('id', variantId).single()
  ok(data.stock === 5, 'stok setelah batal = ' + data.stock)
  const d1 = await admin.from('orders').delete().eq('id', orderId).select('id')
  ok(!d1.error && d1.data.length === 1, 'hapus pesanan dibatalkan gagal')
  const d2 = await admin.from('products').delete().eq('id', productId).select('id')
  ok(!d2.error && d2.data.length === 1, 'hapus produk gagal')
})
await check('15. Data persisten: produk seed masih terbaca dengan klien baru', async () => {
  const fresh = mk()
  const { data, error } = await fresh.from('products').select('id').eq('is_active', true).limit(1)
  if (error) throw new Error(error.message)
  ok(data.length >= 1, 'tidak ada produk (jalankan seed.sql)')
})

const failed = results.filter((r) => !r[0])
console.log(`\n${results.length - failed.length}/${results.length} lulus` + (failed.length ? `, ${failed.length} GAGAL` : ''))
console.log('Catatan: akun uji smoke+...@example.com tidak dihapus otomatis (tanpa service key); hapus manual di Auth > Users bila perlu.')
process.exit(failed.length ? 1 : 0)
