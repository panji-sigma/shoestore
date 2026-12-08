import { Link } from 'react-router-dom'
import { ArrowRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import ShoeImage from '../components/ShoeImage'
import { ErrorState, Skeleton } from '../components/ui'
import { useAsync } from '../hooks/useAsync'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { listCategories, listProducts } from '../services/catalog'

const CAT_IMG = {
  sneakers: '/shoes/sneakers.svg',
  'running-shoes': '/shoes/running.svg',
  'casual-shoes': '/shoes/casual.svg',
  'sport-shoes': '/shoes/sport.svg',
  'formal-shoes': '/shoes/formal.svg',
}

function Grid({ loading, products }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i}><Skeleton className="aspect-[4/3]" /><Skeleton className="mt-3 h-4 w-3/4" /></div>
        ))}
      </div>
    )
  }
  if (!products?.length) return <p className="py-8 text-sm text-ink/50">Belum ada produk.</p>
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  )
}

export default function Home() {
  useDocumentTitle()
  const featured = useAsync(() => listProducts({ featured: true, limit: 4 }), [])
  const latest = useAsync(() => listProducts({ sort: 'newest', limit: 8 }), [])
  const cats = useAsync(listCategories, [])

  const hero = featured.data?.[0]

  return (
    <>
      {/* HERO */}
      <section className="bg-ink text-white">
        <div className="container-page grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="eyebrow">Koleksi terbaru</p>
            <h1 className="mt-4 font-display text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">
              Langkah yang <em className="text-brass">berkelas</em>, setiap hari.
            </h1>
            <p className="mt-5 max-w-md text-base text-white/70">
              Sneakers, sepatu lari, hingga sepatu formal pilihan. Nyaman dipakai, rapi dipandang, dan dikirim langsung ke pintu Anda.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/products" className="btn btn-accent">Belanja sekarang <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/categories" className="btn border border-white/25 text-white hover:bg-white/10">Lihat kategori</Link>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-brass/20 blur-3xl" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10">
              <ShoeImage src={hero?.image || '/shoes/sneakers.svg'} alt={hero?.name || 'Sepatu unggulan'} className="aspect-[4/3] w-full" loading="eager" />
              {hero && (
                <Link to={`/products/${hero.slug}`} className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl bg-white/95 px-4 py-3 text-ink backdrop-blur">
                  <span className="text-sm font-semibold">{hero.name}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* PROMO STRIP */}
      <section className="border-b border-ink/10 bg-bone-100">
        <div className="container-page grid gap-4 py-5 text-sm sm:grid-cols-3">
          <p className="flex items-center gap-3"><Truck className="h-5 w-5 text-brass" /> Pengiriman ke seluruh Indonesia</p>
          <p className="flex items-center gap-3"><ShieldCheck className="h-5 w-5 text-brass" /> Produk dicek sebelum dikirim</p>
          <p className="flex items-center gap-3"><RotateCcw className="h-5 w-5 text-brass" /> Pilihan ukuran lengkap 39–44</p>
        </div>
      </section>

      {/* KATEGORI */}
      <section className="container-page pt-16">
        <div className="mb-6 flex items-end justify-between">
          <div><p className="eyebrow">Kategori</p><h2 className="mt-1 font-display text-4xl">Temukan gayamu</h2></div>
          <Link to="/categories" className="hidden text-sm font-semibold hover:text-brass-600 sm:block">Semua kategori →</Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {(cats.data || []).map((c) => (
            <Link key={c.id} to={`/products?category=${c.slug}`} className="group relative overflow-hidden rounded-2xl border border-ink/10 bg-bone-200">
              <ShoeImage src={CAT_IMG[c.slug] || '/shoes/placeholder.svg'} alt="" className="aspect-[4/3] w-full transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent p-3 pt-8">
                <p className="text-sm font-semibold text-white">{c.name}</p>
              </div>
            </Link>
          ))}
          {cats.loading && Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="aspect-[4/3]" />)}
        </div>
      </section>

      {/* UNGGULAN */}
      <section className="container-page pt-16">
        <div className="mb-6 flex items-end justify-between">
          <div><p className="eyebrow">Pilihan editor</p><h2 className="mt-1 font-display text-4xl">Produk unggulan</h2></div>
        </div>
        {featured.error ? <ErrorState message={featured.error} onRetry={featured.reload} /> : <Grid loading={featured.loading} products={featured.data} />}
      </section>

      {/* BANNER PROMO */}
      <section className="container-page pt-16">
        <div className="relative overflow-hidden rounded-3xl bg-brass-100 px-8 py-12 sm:px-14">
          <div className="max-w-lg">
            <p className="eyebrow">Gratis & mudah</p>
            <h2 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">Daftar sekarang, lacak setiap pesanan Anda.</h2>
            <p className="mt-3 text-sm text-ink/70">Buat akun untuk menyimpan keranjang, mengisi alamat sekali saja, dan memantau status pesanan.</p>
            <Link to="/register" className="btn btn-primary mt-6">Buat akun</Link>
          </div>
          <ShoeImage src="/shoes/running.svg" alt="" className="absolute -right-10 top-1/2 hidden w-[420px] -translate-y-1/2 rotate-[-6deg] rounded-3xl opacity-90 md:block" />
        </div>
      </section>

      {/* TERBARU */}
      <section className="container-page pt-16">
        <div className="mb-6 flex items-end justify-between">
          <div><p className="eyebrow">Baru masuk</p><h2 className="mt-1 font-display text-4xl">Produk terbaru</h2></div>
          <Link to="/products" className="text-sm font-semibold hover:text-brass-600">Lihat semua →</Link>
        </div>
        {latest.error ? <ErrorState message={latest.error} onRetry={latest.reload} /> : <Grid loading={latest.loading} products={latest.data} />}
      </section>
    </>
  )
}
