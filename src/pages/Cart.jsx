import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import ShoeImage from '../components/ShoeImage'
import { EmptyState, PageLoader } from '../components/ui'
import { useCart } from '../contexts/CartContext'
import { useToast } from '../contexts/ToastContext'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { errMsg, rupiah } from '../utils/format'

export default function Cart() {
  useDocumentTitle('Keranjang')
  const { items, loading, subtotal, total, setQuantity, removeItem } = useCart()
  const toast = useToast()
  const navigate = useNavigate()
  const [busyId, setBusyId] = useState(null)

  const run = async (id, fn) => {
    setBusyId(id)
    try { await fn() } catch (e) { toast.error(errMsg(e)) } finally { setBusyId(null) }
  }

  if (loading && items.length === 0) return <PageLoader />

  if (items.length === 0) {
    return (
      <div className="container-page py-10">
        <EmptyState icon={ShoppingBag} title="Keranjang masih kosong" description="Temukan sepatu favorit Anda dan tambahkan ke keranjang." action={<Link to="/products" className="btn btn-primary">Mulai belanja</Link>} />
      </div>
    )
  }

  const problem = items.some((i) => !i.active || i.stock < i.quantity || i.stock === 0)

  return (
    <div className="container-page py-10">
      <p className="eyebrow">Belanja</p>
      <h1 className="mt-1 font-display text-5xl">Keranjang</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <ul className="space-y-4">
          {items.map((it) => {
            const bad = !it.active || it.stock < it.quantity
            return (
              <li key={it.id} className="card flex gap-4 p-4">
                <Link to={`/products/${it.slug}`} className="shrink-0">
                  <ShoeImage src={it.image} alt={it.name} className="h-24 w-32 rounded-xl" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/products/${it.slug}`} className="block truncate font-semibold hover:text-brass-600">{it.name}</Link>
                      <p className="text-xs text-ink/50">Ukuran {it.size}{it.color && ` · ${it.color}`}</p>
                    </div>
                    <button onClick={() => run(it.id, () => removeItem(it.id))} className="rounded-full p-2 text-ink/40 hover:bg-red-50 hover:text-red-600" aria-label={`Hapus ${it.name}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {bad && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-red-600">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {!it.active ? 'Produk tidak tersedia lagi' : it.stock === 0 ? 'Stok habis' : `Stok tersisa ${it.stock}. Kurangi jumlah.`}
                    </p>
                  )}
                  <div className="mt-auto flex items-end justify-between pt-3">
                    <div className="inline-flex items-center rounded-full border border-ink/15">
                      <button className="p-2 disabled:opacity-30" disabled={busyId === it.id || it.quantity <= 1} onClick={() => run(it.id, () => setQuantity(it.id, it.quantity - 1))} aria-label="Kurangi"><Minus className="h-3.5 w-3.5" /></button>
                      <span className="w-8 text-center text-sm font-semibold">{it.quantity}</span>
                      <button className="p-2 disabled:opacity-30" disabled={busyId === it.id || it.quantity >= it.stock} onClick={() => run(it.id, () => setQuantity(it.id, it.quantity + 1))} aria-label="Tambah"><Plus className="h-3.5 w-3.5" /></button>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-ink/50">{rupiah(it.price)} × {it.quantity}</p>
                      <p className="font-bold">{rupiah(it.price * it.quantity)}</p>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>

        <aside className="card h-fit p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-3xl">Ringkasan</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-ink/60">Subtotal</dt><dd>{rupiah(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink/60">Ongkos kirim</dt><dd className="text-ink/60">Dikonfirmasi admin</dd></div>
            <div className="flex justify-between border-t border-ink/10 pt-4 text-base font-bold"><dt>Total</dt><dd>{rupiah(total)}</dd></div>
          </dl>
          <button className="btn btn-primary mt-6 w-full py-3" disabled={problem} onClick={() => navigate('/checkout')}>Lanjut ke checkout</button>
          {problem && <p className="mt-2 text-center text-xs text-red-600">Perbaiki item bermasalah terlebih dahulu.</p>}
          <Link to="/products" className="mt-3 block text-center text-sm text-ink/60 hover:text-ink">Lanjut belanja</Link>
        </aside>
      </div>
    </div>
  )
}
