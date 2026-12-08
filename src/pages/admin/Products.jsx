import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eraser, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import ShoeImage from '../../components/ShoeImage'
import { Badge, ConfirmModal, EmptyState, ErrorState, PageLoader } from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useToast } from '../../contexts/ToastContext'
import { listProducts } from '../../services/catalog'
import { cleanupOrphanFiles, deleteProduct, setProductActive } from '../../services/adminCatalog'
import { errMsg, rupiah } from '../../utils/format'
import { STORE } from '../../config/store'

export default function AdminProducts() {
  useDocumentTitle('Produk · Admin')
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(() => listProducts({ includeInactive: true }), [])
  const [q, setQ] = useState('')
  const [target, setTarget] = useState(null)
  const [busy, setBusy] = useState(false)
  const [cleaning, setCleaning] = useState(false)

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (data || []).filter((p) => !s || p.name.toLowerCase().includes(s) || p.category?.name.toLowerCase().includes(s))
  }, [data, q])

  const remove = async () => {
    setBusy(true)
    try {
      await deleteProduct(target.id)
      toast.success(`"${target.name}" dihapus`)
      setTarget(null)
      reload()
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const toggle = async (p) => {
    try {
      await setProductActive(p.id, !p.is_active)
      toast.success(p.is_active ? 'Produk disembunyikan dari toko' : 'Produk ditampilkan di toko')
      reload()
    } catch (e) {
      toast.error(errMsg(e))
    }
  }

  const cleanup = async () => {
    setCleaning(true)
    try {
      const n = await cleanupOrphanFiles()
      toast.success(n ? `${n} file tidak terpakai dihapus dari storage` : 'Tidak ada file yatim di storage')
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setCleaning(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl">Produk</h1>
          <p className="text-sm text-ink/60">Kelola katalog, harga, foto, dan stok per ukuran.</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-outline" onClick={cleanup} disabled={cleaning} title="Hapus file di Storage yang tidak dipakai produk mana pun">
            <Eraser className="h-4 w-4" /> {cleaning ? 'Membersihkan…' : 'Bersihkan file'}
          </button>
          <Link to="/admin/products/new" className="btn btn-primary"><Plus className="h-4 w-4" /> Tambah produk</Link>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-ink/10 p-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
            <input className="input pl-10" placeholder="Cari produk / kategori…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari produk" />
          </div>
        </div>

        {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : rows.length === 0 ? (
          <EmptyState title={q ? 'Tidak ada hasil' : 'Belum ada produk'} description={q ? 'Coba kata kunci lain.' : 'Tambahkan produk pertama Anda.'} action={!q && <Link to="/admin/products/new" className="btn btn-primary">Tambah produk</Link>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-bone-50">
                  <th className="th">Produk</th><th className="th">Kategori</th><th className="th text-right">Harga</th>
                  <th className="th text-right">Stok</th><th className="th">Status</th><th className="th text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {rows.map((p) => (
                  <tr key={p.id} className="hover:bg-bone-50">
                    <td className="td">
                      <div className="flex items-center gap-3">
                        <ShoeImage src={p.image} alt="" className="h-12 w-16 shrink-0 rounded-lg" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{p.name}</p>
                          <p className="text-xs text-ink/50">{p.variants.length} varian{p.is_featured && ' · Unggulan'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="td">{p.category?.name || <span className="text-ink/40">—</span>}</td>
                    <td className="td text-right font-semibold">{rupiah(p.price)}</td>
                    <td className="td text-right">
                      <span className={p.totalStock === 0 ? 'font-bold text-red-600' : p.totalStock <= STORE.lowStockThreshold * 2 ? 'font-bold text-brass-600' : ''}>{p.totalStock}</span>
                    </td>
                    <td className="td">
                      <button onClick={() => toggle(p)} title="Klik untuk ubah status" aria-label={`Ubah status ${p.name}`}>
                        <Badge className={p.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-700'}>{p.is_active ? 'Aktif' : 'Disembunyikan'}</Badge>
                      </button>
                    </td>
                    <td className="td">
                      <div className="flex justify-end gap-1">
                        <Link to={`/admin/products/${p.id}/edit`} className="rounded-full p-2 hover:bg-ink/5" aria-label={`Edit ${p.name}`}><Pencil className="h-4 w-4" /></Link>
                        <button onClick={() => setTarget(p)} className="rounded-full p-2 text-red-600 hover:bg-red-50" aria-label={`Hapus ${p.name}`}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(target)}
        title="Hapus produk?"
        message={`"${target?.name}" beserta varian dan fotonya akan dihapus permanen. Riwayat pesanan yang sudah ada tetap tersimpan.`}
        loading={busy}
        onConfirm={remove}
        onClose={() => setTarget(null)}
      />
    </div>
  )
}
