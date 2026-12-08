import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { ConfirmModal, EmptyState, ErrorState, Field, Modal, PageLoader, Spinner } from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useToast } from '../../contexts/ToastContext'
import { listCategories } from '../../services/catalog'
import { categoryProductCounts, deleteCategory, saveCategory } from '../../services/adminCatalog'
import { errMsg } from '../../utils/format'

export default function AdminCategories() {
  useDocumentTitle('Kategori · Admin')
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(async () => {
    const [cats, counts] = await Promise.all([listCategories(), categoryProductCounts()])
    return cats.map((c) => ({ ...c, count: counts[c.id] || 0 }))
  }, [])

  const [editing, setEditing] = useState(null) // {id?, name, description}
  const [fieldErr, setFieldErr] = useState('')
  const [target, setTarget] = useState(null)
  const [busy, setBusy] = useState(false)

  const open = (c) => { setFieldErr(''); setEditing(c ? { id: c.id, name: c.name, description: c.description || '' } : { name: '', description: '' }) }

  const submit = async (e) => {
    e.preventDefault()
    if (editing.name.trim().length < 2) return setFieldErr('Nama kategori minimal 2 karakter')
    setBusy(true)
    try {
      await saveCategory(editing)
      toast.success(editing.id ? 'Kategori diperbarui' : 'Kategori ditambahkan')
      setEditing(null)
      reload()
    } catch (err) {
      setFieldErr(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await deleteCategory(target.id)
      toast.success('Kategori dihapus')
      setTarget(null)
      reload()
    } catch (err) {
      toast.error(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-4xl">Kategori</h1><p className="text-sm text-ink/60">Kelompokkan produk agar mudah dicari.</p></div>
        <button className="btn btn-primary" onClick={() => open(null)}><Plus className="h-4 w-4" /> Tambah kategori</button>
      </div>

      <div className="card overflow-hidden">
        {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : data.length === 0 ? (
          <EmptyState title="Belum ada kategori" action={<button className="btn btn-primary" onClick={() => open(null)}>Tambah kategori</button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="bg-bone-50"><th className="th">Nama</th><th className="th">Deskripsi</th><th className="th text-right">Produk</th><th className="th text-right">Aksi</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {data.map((c) => (
                  <tr key={c.id} className="hover:bg-bone-50">
                    <td className="td font-semibold">{c.name}<p className="text-xs font-normal text-ink/40">/{c.slug}</p></td>
                    <td className="td max-w-md text-ink/60">{c.description || '—'}</td>
                    <td className="td text-right">{c.count}</td>
                    <td className="td">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => open(c)} className="rounded-full p-2 hover:bg-ink/5" aria-label={`Edit ${c.name}`}><Pencil className="h-4 w-4" /></button>
                        <button onClick={() => setTarget(c)} className="rounded-full p-2 text-red-600 hover:bg-red-50" aria-label={`Hapus ${c.name}`}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => !busy && setEditing(null)}
        title={editing?.id ? 'Edit kategori' : 'Tambah kategori'}
        size="sm"
        footer={<><button className="btn btn-outline" onClick={() => setEditing(null)} disabled={busy}>Batal</button><button className="btn btn-primary" form="cat-form" disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />} Simpan</button></>}
      >
        {editing && (
          <form id="cat-form" onSubmit={submit} className="space-y-4" noValidate>
            <Field label="Nama kategori" error={fieldErr}>
              <input autoFocus className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} maxLength={60} />
            </Field>
            <Field label="Deskripsi (opsional)">
              <textarea rows={3} className="input" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} maxLength={300} />
            </Field>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(target)}
        title="Hapus kategori?"
        message={target?.count ? `Kategori "${target.name}" dipakai ${target.count} produk. Produk tidak ikut terhapus, tetapi menjadi tanpa kategori.` : `Kategori "${target?.name}" akan dihapus.`}
        loading={busy}
        onConfirm={remove}
        onClose={() => setTarget(null)}
      />
    </div>
  )
}
