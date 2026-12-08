import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Check, Minus, Plus, ShoppingBag } from 'lucide-react'
import ShoeImage from '../components/ShoeImage'
import { EmptyState, ErrorState, PageLoader, Spinner } from '../components/ui'
import { useAsync } from '../hooks/useAsync'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'
import { useToast } from '../contexts/ToastContext'
import { getProductBySlug } from '../services/catalog'
import { cx, errMsg, rupiah } from '../utils/format'

export default function ProductDetail() {
  const { slug } = useParams()
  const { data: product, loading, error, reload } = useAsync(() => getProductBySlug(slug), [slug])
  useDocumentTitle(product?.name)

  const { isAuthenticated } = useAuth()
  const { addItem } = useCart()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [imgIdx, setImgIdx] = useState(0)
  const [color, setColor] = useState('')
  const [size, setSize] = useState('')
  const [qty, setQty] = useState(1)
  const [adding, setAdding] = useState(false)

  const colors = useMemo(() => [...new Set((product?.variants || []).map((v) => v.color).filter(Boolean))], [product])

  useEffect(() => {
    setImgIdx(0)
    setSize('')
    setQty(1)
    setColor(colors[0] || '')
  }, [product?.id, colors])

  const sizeOptions = useMemo(
    () => (product?.variants || []).filter((v) => (colors.length ? v.color === color : true)),
    [product, color, colors.length],
  )
  const selected = sizeOptions.find((v) => v.size === size)
  const colorStock = (c) => (product?.variants || []).filter((v) => v.color === c).reduce((s, v) => s + v.stock, 0)

  if (loading) return <PageLoader />
  if (error) return <div className="container-page"><ErrorState message={error} onRetry={reload} /></div>
  if (!product) {
    return (
      <div className="container-page">
        <EmptyState title="Produk tidak ditemukan" description="Produk mungkin sudah tidak tersedia." action={<Link to="/products" className="btn btn-primary">Lihat semua produk</Link>} />
      </div>
    )
  }

  const add = async () => {
    if (!isAuthenticated) {
      toast.info('Silakan masuk untuk menambahkan ke keranjang')
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    if (!selected) return toast.error('Pilih ukuran terlebih dahulu')
    setAdding(true)
    try {
      const { capped } = await addItem(selected, qty)
      toast.success(capped ? 'Ditambahkan (jumlah disesuaikan dengan stok tersedia)' : 'Ditambahkan ke keranjang')
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setAdding(false)
    }
  }

  const images = product.images.length ? product.images : [{ id: 'none', url: null }]

  return (
    <div className="container-page py-10">
      <nav className="mb-6 text-sm text-ink/50" aria-label="Breadcrumb">
        <Link to="/products" className="hover:text-ink">Produk</Link>
        {product.category && <> / <Link to={`/products?category=${product.category.slug}`} className="hover:text-ink">{product.category.name}</Link></>}
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Galeri */}
        <div>
          <div className="overflow-hidden rounded-3xl border border-ink/10 bg-bone-200">
            <ShoeImage src={images[imgIdx]?.url} alt={product.name} className="aspect-[4/3] w-full" loading="eager" />
          </div>
          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-3">
              {images.map((im, i) => (
                <button key={im.id} onClick={() => setImgIdx(i)} className={cx('overflow-hidden rounded-xl border-2', i === imgIdx ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100')} aria-label={`Foto ${i + 1}`}>
                  <ShoeImage src={im.url} alt="" className="aspect-square w-full" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <p className="eyebrow">{product.category?.name || 'ShoeStore'}</p>
          <h1 className="mt-2 font-display text-5xl leading-[1.05]">{product.name}</h1>
          <p className="mt-4 text-3xl font-bold">{rupiah(product.price)}</p>
          <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-ink/70">{product.description || 'Belum ada deskripsi.'}</p>

          {colors.length > 0 && (
            <div className="mt-7">
              <p className="label">Warna: <span className="normal-case tracking-normal text-ink">{color}</span></p>
              <div className="flex flex-wrap gap-2">
                {colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => { setColor(c); setSize('') }}
                    disabled={colorStock(c) === 0}
                    className={cx('rounded-full border px-4 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:line-through disabled:opacity-40', c === color ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white hover:border-ink')}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6">
            <p className="label">Ukuran</p>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {sizeOptions.map((v) => (
                <button
                  key={v.id}
                  disabled={v.stock === 0}
                  onClick={() => { setSize(v.size); setQty(1) }}
                  className={cx('rounded-xl border py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:bg-bone-100 disabled:text-ink/30 disabled:line-through', v.size === size ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white hover:border-ink')}
                  aria-pressed={v.size === size}
                >
                  {v.size}
                </button>
              ))}
            </div>
            <p className="mt-2 min-h-5 text-xs text-ink/60" aria-live="polite">
              {selected ? (selected.stock <= 5 ? `Stok ukuran ${selected.size}: tinggal ${selected.stock}` : `Stok ukuran ${selected.size}: ${selected.stock} tersedia`) : 'Pilih ukuran untuk melihat stok.'}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center rounded-full border border-ink/15 bg-white">
              <button className="p-3 disabled:opacity-30" onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1} aria-label="Kurangi jumlah"><Minus className="h-4 w-4" /></button>
              <span className="w-10 text-center text-sm font-semibold" aria-live="polite">{qty}</span>
              <button className="p-3 disabled:opacity-30" onClick={() => setQty(Math.min(selected?.stock || 1, qty + 1))} disabled={!selected || qty >= selected.stock} aria-label="Tambah jumlah"><Plus className="h-4 w-4" /></button>
            </div>
            <button onClick={add} disabled={adding || product.totalStock === 0} className="btn btn-primary flex-1 py-3.5 sm:flex-none sm:px-10">
              {adding ? <Spinner className="h-4 w-4 text-white" /> : <ShoppingBag className="h-4 w-4" />}
              {product.totalStock === 0 ? 'Stok habis' : 'Tambah ke keranjang'}
            </button>
          </div>

          <ul className="mt-8 space-y-2 border-t border-ink/10 pt-6 text-sm text-ink/70">
            <li className="flex gap-2"><Check className="h-4 w-4 text-brass" /> Total stok semua ukuran: {product.totalStock}</li>
            <li className="flex gap-2"><Check className="h-4 w-4 text-brass" /> Stok dikurangi saat pesanan Anda dikonfirmasi</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
