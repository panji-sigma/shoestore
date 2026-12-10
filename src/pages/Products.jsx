import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SearchX, SlidersHorizontal, X } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import { EmptyState, ErrorState, Skeleton } from '../components/ui'
import { useAsync } from '../hooks/useAsync'
import { useDebounce } from '../hooks/useDebounce'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { listCategories, listProducts } from '../services/catalog'
import { cx } from '../utils/format'

export default function Products() {
  useDocumentTitle('Produk')
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const categorySlug = params.get('category') || ''
  const sort = params.get('sort') || 'newest'
  const min = params.get('min') || ''
  const max = params.get('max') || ''

  const [search, setSearch] = useState(q)
  const [minV, setMinV] = useState(min)
  const [maxV, setMaxV] = useState(max)
  const [showFilters, setShowFilters] = useState(false)
  const debounced = useDebounce(search)

  // Sinkronkan input saat URL berubah dari luar (mis. pencarian di navbar)
  useEffect(() => {
  setSearch(q)
}, [q])
  useEffect(() => { setMinV(min); setMaxV(max) }, [min, max])

  const update = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setParams(next, { replace: true })
  }

  // Pencarian ter-debounce
  useEffect(() => {
    if (debounced !== q) update({ q: debounced.trim() })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced])

  const cats = useAsync(listCategories, [])
  const category = useMemo(() => cats.data?.find((c) => c.slug === categorySlug), [cats.data, categorySlug])
  const catReady = !categorySlug || !cats.loading

  const products = useAsync(
    () => (catReady ? listProducts({ search: q, categoryId: category?.id, minPrice: min, maxPrice: max, sort }) : Promise.resolve(null)),
    [q, category?.id, min, max, sort, catReady],
  )

  const activeFilters = [categorySlug, min, max, q].filter(Boolean).length
  const clearAll = () => setParams({}, { replace: true })

  const filters = (
    <div className="space-y-7">
      <div>
        <p className="label">Kategori</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => update({ category: '' })} className={cx('rounded-full border px-3.5 py-1.5 text-sm font-medium', !categorySlug ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white hover:border-ink')}>
            Semua
          </button>
          {(cats.data || []).map((c) => (
            <button key={c.id} onClick={() => update({ category: c.slug })} className={cx('rounded-full border px-3.5 py-1.5 text-sm font-medium', categorySlug === c.slug ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white hover:border-ink')}>
              {c.name}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="label">Rentang harga (Rp)</p>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => { e.preventDefault(); update({ min: minV, max: maxV }) }}
        >
          <input type="number" min="0" inputMode="numeric" value={minV} onChange={(e) => setMinV(e.target.value)} placeholder="Min" className="input" aria-label="Harga minimum" />
          <span className="text-ink/40">–</span>
          <input type="number" min="0" inputMode="numeric" value={maxV} onChange={(e) => setMaxV(e.target.value)} placeholder="Maks" className="input" aria-label="Harga maksimum" />
          <button className="btn btn-primary btn-sm" type="submit">Terapkan</button>
        </form>
      </div>
    </div>
  )

  return (
    <div className="container-page py-10">
      <div className="mb-8">
        <p className="eyebrow">Katalog</p>
        <h1 className="mt-1 font-display text-5xl">{category ? category.name : 'Semua sepatu'}</h1>
        {category?.description && <p className="mt-2 max-w-xl text-sm text-ink/60">{category.description}</p>}
      </div>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">{filters}</aside>

        <div>
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] flex-1">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau deskripsi…" className="input" aria-label="Cari produk" />
            </div>
            <button className="btn btn-outline lg:hidden" onClick={() => setShowFilters(!showFilters)}>
              <SlidersHorizontal className="h-4 w-4" /> Filter {activeFilters > 0 && `(${activeFilters})`}
            </button>
            <select value={sort} onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })} className="input w-auto" aria-label="Urutkan">
              <option value="newest">Terbaru</option>
              <option value="price_asc">Harga termurah</option>
              <option value="price_desc">Harga termahal</option>
            </select>
          </div>

          {showFilters && <div className="card mb-6 animate-rise p-5 lg:hidden">{filters}</div>}

          {activeFilters > 0 && (
            <div className="mb-5 flex flex-wrap items-center gap-2 text-sm">
              {q && <Chip onClear={() => update({ q: '' })}>“{q}”</Chip>}
              {category && <Chip onClear={() => update({ category: '' })}>{category.name}</Chip>}
              {(min || max) && <Chip onClear={() => update({ min: '', max: '' })}>Rp {min || 0} – {max || '∞'}</Chip>}
              <button onClick={clearAll} className="text-xs font-semibold text-ink/60 underline">Hapus semua</button>
            </div>
          )}

          {products.error ? (
            <ErrorState message={products.error} onRetry={products.reload} />
          ) : products.loading || !products.data ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <div key={i}><Skeleton className="aspect-[4/3]" /><Skeleton className="mt-3 h-4 w-3/4" /></div>)}
            </div>
          ) : products.data.length === 0 ? (
            <EmptyState icon={SearchX} title="Produk tidak ditemukan" description="Coba ubah kata kunci atau hapus sebagian filter." action={<button onClick={clearAll} className="btn btn-primary">Reset filter</button>} />
          ) : (
            <>
              <p className="mb-4 text-sm text-ink/50">{products.data.length} produk</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 xl:grid-cols-3">
                {products.data.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Chip({ children, onClear }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-bone-200 px-3 py-1 text-xs font-semibold">
      {children}
      <button onClick={onClear} aria-label="Hapus filter"><X className="h-3 w-3" /></button>
    </span>
  )
}
