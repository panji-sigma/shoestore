# ShoeStore

E-commerce sepatu berbasis **React + Vite + Tailwind CSS** dengan **Supabase** (PostgreSQL, Auth, Storage).
Terdiri dari toko untuk pelanggan dan dashboard admin.

> **Status verifikasi (jujur):** kode sudah lolos pengecekan sintaks dan bundling statis, tetapi
> **belum pernah dijalankan terhadap Supabase sungguhan** karena lingkungan pembuatan tidak punya akses
> jaringan dan kredensial Supabase Anda. Gunakan `npm run smoke` (lihat bagian *Pengujian*) untuk
> membuktikan semuanya bekerja di project Anda sebelum dipakai.

## Fitur

**Pelanggan:** beranda, katalog (cari, filter kategori & harga, urut harga), detail produk (ukuran, warna, stok per ukuran),
keranjang (tersimpan di database), checkout, registrasi/login/logout, profil, riwayat & status pesanan, pembatalan pesanan *pending*.

**Admin:** dashboard (statistik, grafik, terlaris, pesanan terbaru, statistik stok), CRUD produk (foto, harga, kategori, deskripsi,
ukuran + warna + stok), CRUD kategori, manajemen pesanan (detail, ubah status, konfirmasi pembayaran manual, hapus pesanan batal),
daftar pelanggan + riwayat pembelian, laporan penjualan (filter tanggal, harian/bulanan, ekspor **PDF** dan **Excel**).

## Pembayaran

Tidak ada payment gateway. Tersedia tiga mode yang **semuanya tercatat di tabel `orders`/`payments`**:

| Metode | Perilaku |
|---|---|
| Transfer bank (manual) | Pembayaran `pending`; admin menekan *Konfirmasi pembayaran*. |
| COD | Pembayaran `pending`; admin mengonfirmasi saat uang diterima. |
| Simulasi (demo) | Langsung dicatat `paid` tanpa uang sungguhan, hanya untuk demonstrasi. |

Rekening yang tampil ke pelanggan diatur di `src/config/store.js` — **ganti dengan data asli toko Anda.**

## Alur stok & transaksi

* Checkout memanggil fungsi database `place_order` (atomik): mengunci baris varian, memeriksa stok, **menghitung total dari harga di database**
  (bukan dari browser), membuat `orders` + `order_items` + `payments`, mengurangi stok, lalu mengosongkan keranjang.
* Stok **berkurang saat pelanggan mengonfirmasi pesanan** (checkout) agar tidak terjadi overselling.
* Pesanan dibatalkan (pelanggan saat *pending*, atau admin) → stok **otomatis dikembalikan**; pesanan batal tidak bisa dibuka kembali.
* Pendapatan/laporan = pesanan `payment_status = paid` dan status bukan `dibatalkan`.

## Keamanan

* Supabase Auth untuk akun & password (tidak ada password yang disimpan manual).
* **RLS aktif di semua tabel** (`002_rls.sql`). Customer hanya membaca/menulis data miliknya; admin ditentukan oleh kolom `profiles.role`.
* Role **tidak dapat diubah dari browser** (trigger `guard_profile_update`); promosi admin hanya lewat SQL Editor.
* Operasi sensitif (checkout, ubah status, konfirmasi bayar, laporan) adalah fungsi `SECURITY DEFINER` yang memeriksa `is_admin()`/`auth.uid()` di server.
* Storage: bucket `product-images` publik untuk dibaca, tetapi hanya admin yang boleh upload/ubah/hapus/list; server membatasi 2 MB dan JPEG/PNG/WebP.
* Frontend hanya memakai **anon key**. Jangan pernah menaruh `service_role` key di `.env` frontend.
* Menyembunyikan menu di UI hanyalah kenyamanan; penegakan akses ada di database.

## Instalasi

Prasyarat: Node.js 20+ dan akun [Supabase](https://supabase.com).

### 1. Buat project Supabase
Buat project baru, tunggu hingga siap.

### 2. Jalankan SQL (urut!)
Buka **SQL Editor**, lalu jalankan isi file berikut satu per satu:

1. `supabase/migrations/001_schema.sql` — tabel, relasi, trigger
2. `supabase/migrations/002_rls.sql` — Row Level Security
3. `supabase/migrations/003_functions.sql` — checkout, status pesanan, pembayaran
4. `supabase/migrations/004_reports.sql` — statistik & laporan
5. `supabase/migrations/005_storage.sql` — bucket foto produk + policy
6. `supabase/seed.sql` — kategori & produk contoh (opsional tapi disarankan)

(Alternatif: Supabase CLI `supabase link` lalu `supabase db push`.)

### 3. Pengaturan Auth
**Authentication → Providers → Email.** Untuk pengembangan lokal, matikan *Confirm email* agar akun baru langsung aktif
(untuk produksi sebaiknya dinyalakan; aplikasi sudah menangani pesan "cek email"). Atur *Site URL* ke alamat aplikasi Anda.

### 4. Environment
```bash
cp .env.example .env
```
Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari **Project Settings → API**.

### 5. Jalankan
```bash
npm install
npm run dev        # http://localhost:5173
```

### 6. Jadikan akun admin
1. Daftar lewat halaman `/register` dengan email Anda.
2. Di SQL Editor jalankan:
   ```sql
   update public.profiles set role = 'admin' where email = 'email-anda@contoh.com';
   ```
3. Logout lalu login lagi → Anda diarahkan ke `/admin`.

### 7. (Opsional) Data demo laporan
Setelah ada minimal satu akun customer, jalankan ulang `supabase/seed.sql`; bagian terakhirnya membuat 16 pesanan demo agar grafik terisi.

## Foto produk

Produk seed memakai **ilustrasi bawaan** (`public/shoes/*.svg`), bukan foto asli. Untuk foto sungguhan:
**Admin → Produk → Edit → Unggah foto.** File masuk ke Supabase Storage dan URL-nya tersimpan di `product_images`.
Foto bisa diganti/dihapus di form yang sama. Tombol **Bersihkan file** di daftar produk menghapus file Storage yang tidak lagi direferensikan.

## Pengujian

Skrip `scripts/smoke-test.mjs` menjalankan pemeriksaan otomatis terhadap project Anda (registrasi, login, RLS, CRUD produk, upload Storage,
keranjang, checkout, total server-side, pengurangan & pengembalian stok, ubah status, laporan, hak akses):

```bash
# isi SMOKE_ADMIN_EMAIL / SMOKE_ADMIN_PASSWORD di .env (akun admin dari langkah 6)
npm run smoke
```

Skrip membuat data uji (akun `smoke+...@example.com`) dan membersihkan produk/pesanan ujinya. Akun uji perlu dihapus manual di **Auth → Users**.

## Build produksi

```bash
npm run build      # output di dist/
npm run preview
```
Deploy `dist/` ke hosting statis mana pun (Netlify, Vercel, Cloudflare Pages). Set variabel `VITE_SUPABASE_*` di pengaturan hosting dan
arahkan semua rute ke `index.html` (SPA fallback).

## Struktur

```
src/
  components/   komponen UI bersama (ui, Navbar, Footer, ProductCard, ...)
  contexts/     Auth, Cart, Toast
  hooks/        useAsync, useDebounce, useDocumentTitle
  layouts/      StoreLayout, AuthLayout, AdminLayout
  pages/        halaman customer;  pages/admin/ halaman admin
  services/     akses Supabase (catalog, adminCatalog, orders, admin, exporters)
  utils/        format & validasi
  config/       data toko (store.js)
public/shoes/   ilustrasi produk bawaan
supabase/       migrations/ (001-005) + seed.sql
scripts/        smoke-test.mjs
```

## Batasan yang perlu Anda ketahui

* Belum diuji end-to-end di browser/Supabase oleh pembuat (lihat catatan status di atas).
* Tidak ada payment gateway, perhitungan ongkir, atau notifikasi email pesanan.
* Paket `xlsx` (SheetJS dari npm, v0.18.5) dipakai hanya untuk **menulis** file Excel; pembacaan file tak tepercaya tidak dilakukan.
* Admin tidak punya UI untuk mengubah role pengguna; lakukan lewat SQL.
