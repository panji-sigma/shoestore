import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import ShoeImage from '../components/ShoeImage'
import { ErrorState, Skeleton } from '../components/ui'
import { useAsync } from '../hooks/useAsync'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { listCategories } from '../services/catalog'

const CAT_IMG = {
  sneakers: '/shoes/sneakers.svg',
  'running-shoes': '/shoes/running.svg',
  'casual-shoes': '/shoes/casual.svg',
  'sport-shoes': '/shoes/sport.svg',
  'formal-shoes': '/shoes/formal.svg',
}

export default function Categories() {
  useDocumentTitle('Kategori')
  const { data, loading, error, reload } = useAsync(listCategories, [])

  return (
    <div className="container-page py-10">
      <p className="eyebrow">Kategori</p>
      <h1 className="mt-1 font-display text-5xl">Pilih kategori</h1>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading && Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="aspect-[4/3]" />)}
          {(data || []).map((c) => (
            <Link key={c.id} to={`/products?category=${c.slug}`} className="group card overflow-hidden transition hover:border-ink/30">
              <ShoeImage src={CAT_IMG[c.slug] || '/shoes/placeholder.svg'} alt="" className="aspect-[4/3] w-full transition duration-500 group-hover:scale-105" />
              <div className="flex items-start justify-between gap-3 p-5">
                <div>
                  <h2 className="font-display text-3xl">{c.name}</h2>
                  <p className="mt-1 text-sm text-ink/60">{c.description || 'Lihat koleksi kategori ini.'}</p>
                </div>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-ink/40 transition group-hover:text-brass" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
