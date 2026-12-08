import { Link } from 'react-router-dom'
import ShoeImage from './ShoeImage'
import { rupiah } from '../utils/format'

export default function ProductCard({ product }) {
  const out = product.totalStock <= 0
  return (
    <Link to={`/products/${product.slug}`} className="group block animate-rise">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-ink/10 bg-bone-200">
        <ShoeImage
          src={product.image}
          alt={product.name}
          className="h-full w-full transition duration-500 group-hover:scale-105"
        />
        {product.is_featured && (
          <span className="absolute left-3 top-3 rounded-full bg-ink px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
            Unggulan
          </span>
        )}
        {out && (
          <span className="absolute inset-0 grid place-items-center bg-white/70 text-sm font-semibold uppercase tracking-widest text-ink">
            Stok habis
          </span>
        )}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-ink/50">{product.category?.name || 'Tanpa kategori'}</p>
          <h3 className="truncate text-base font-semibold group-hover:text-brass-600">{product.name}</h3>
          <p className="mt-0.5 text-xs text-ink/50">{out ? 'Tidak tersedia' : `Stok ${product.totalStock}`}</p>
        </div>
        <p className="shrink-0 text-base font-bold">{rupiah(product.price)}</p>
      </div>
    </Link>
  )
}
