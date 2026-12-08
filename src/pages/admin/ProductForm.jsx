import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ImagePlus, Plus, Star, Trash2, X } from 'lucide-react'
import ShoeImage from '../../components/ShoeImage'
import { ErrorState, Field, PageLoader, Spinner } from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useToast } from '../../contexts/ToastContext'
import { getProductById, listCategories } from '../../services/catalog'
import { saveProduct } from '../../services/adminCatalog'
import { cx, errMsg } from '../../utils/format'
import { MAX_IMAGE_BYTES, validateImageFile, validateProduct } from '../../utils/validators'

const EMPTY = {
  name: '', description: '', price: '', category_id: '', is_featured: false, is_active: true,
  variants: [{ size: '40', color: '', stock: 0 }],
  images: [],
}

export default function ProductForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  useDocumentTitle(isEdit ? 'Edit produk' : 'Produk baru')
  const navigate = useNavigate()
  const toast = useToast()
  const fileRef = useRef(null)

  const cats = useAsync(listCategories, [])
  const existing = useAsync(() => (isEdit ? getProductById(id) : Promise.resolve(null)), [id])

  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const p = existing.data
    if (!p) return
    setForm({
      id: p.id,
      name: p.name,
      description: p.description || '',
      price: String(p.price),
      category_id: p.category_id || '',
      is_featured: p.is_featured,
      is_active: p.is_active,
      variants: p.variants.map((v) => ({ id: v.id, size: v.size, color: v.color, stock: v.stock })),
      images: p.images.map((i) => ({ id: i.id, url: i.url, storage_path: i.storage_path, is_primary: i.is_primary })),
    })
  }, [existing.data])

  // Lepaskan object URL pratinjau saat unmount
  useEffect(() => () => form.images.forEach((i) => i.preview && URL.revokeObjectURL(i.preview)), []) // eslint-disable-line

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  /* ---- Varian ---- */
  const setVariant = (i, k, v) => setForm({ ...form, variants: form.variants.map((x, idx) => (idx === i ? { ...x, [k]: v } : x)) })
  const addVariant = () => {
    const last = form.variants[form.variants.length - 1]
    setForm({ ...form, variants: [...form.variants, { size: '', color: last?.color || '', stock: 0 }] })
  }
  const removeVariant = (i) => setForm({ ...form, variants: form.variants.filter((_, idx) => idx !== i) })
  const addSizeRange = () => {
    const color = form.variants[0]?.color || ''
    const have = new Set(form.variants.map((v) => `${v.size}|${v.color}`))
    const extra = []
    for (let s = 39; s <= 44; s++) if (!have.has(`${s}|${color}`)) extra.push({ size: String(s), color, stock: 0 })
    const base = form.variants.filter((v) => v.size !== '' )
    setForm({ ...form, variants: [...base, ...extra] })
  }

  /* ---- Foto ---- */
  const onFiles = (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    const accepted = []
    for (const f of files) {
      const problem = validateImageFile(f)
      if (problem) toast.error(problem)
      else accepted.push({ file: f, preview: URL.createObjectURL(f), is_primary: false })
    }
    if (!accepted.length) return
    setForm((prev) => {
      const images = [...prev.images, ...accepted]
      if (!images.some((i) => i.is_primary)) images[0] = { ...images[0], is_primary: true }
      return { ...prev, images }
    })
  }
  const makePrimary = (idx) => setForm({ ...form, images: form.images.map((im, i) => ({ ...im, is_primary: i === idx })) })
  const removeImage = (idx) => {
    const img = form.images[idx]
    if (img.preview) URL.revokeObjectURL(img.preview)
    const images = form.images.filter((_, i) => i !== idx)
    if (images.length && !images.some((i) => i.is_primary)) images[0] = { ...images[0], is_primary: true }
    setForm({ ...form, images })
  }
  const replaceImage = (idx, file) => {
    const problem = validateImageFile(file)
    if (problem) return toast.error(problem)
    const old = form.images[idx]
    if (old.preview) URL.revokeObjectURL(old.preview)
    // "Ganti" = hapus foto lama (jika sudah tersimpan) + tambahkan file baru di posisi yang sama
    const images = form.images.map((im, i) => (i === idx ? { file, preview: URL.createObjectURL(file), is_primary: old.is_primary } : im))
    setForm({ ...form, images })
  }

  const submit = async (e) => {
    e.preventDefault()
    const er = validateProduct(form)
    setErrors(er)
    if (Object.keys(er).length) {
      toast.error('Periksa kembali isian yang ditandai')
      return
    }
    setBusy(true)
    try {
      await saveProduct(form)
      toast.success(isEdit ? 'Produk diperbarui' : 'Produk ditambahkan')
      navigate('/admin/products')
    } catch (err) {
      toast.error(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  if (isEdit && existing.loading) return <PageLoader />
  if (isEdit && existing.error) return <ErrorState message={existing.error} onRetry={existing.reload} />
  if (isEdit && !existing.data) return <ErrorState message="Produk tidak ditemukan" />

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link to="/admin/products" className="inline-flex items-center gap-1 text-sm text-ink/60 hover:text-ink"><ChevronLeft className="h-4 w-4" /> Produk</Link>
        <h1 className="mt-1 font-display text-4xl">{isEdit ? 'Edit produk' : 'Tambah produk'}</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card space-y-5 p-6">
            <h2 className="font-display text-2xl">Informasi dasar</h2>
            <Field label="Nama produk" error={errors.name}>
              <input className={cx('input', errors.name && 'input-error')} value={form.name} onChange={set('name')} maxLength={120} />
            </Field>
            <Field label="Deskripsi" error={errors.description}>
              <textarea rows={5} className={cx('input', errors.description && 'input-error')} value={form.description} onChange={set('description')} maxLength={4000} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Harga (Rp)" error={errors.price}>
                <input type="number" min="0" step="1000" inputMode="numeric" className={cx('input', errors.price && 'input-error')} value={form.price} onChange={set('price')} />
              </Field>
              <Field label="Kategori" error={errors.category_id}>
                <select className={cx('input', errors.category_id && 'input-error')} value={form.category_id} onChange={set('category_id')}>
                  <option value="">Pilih kategori…</option>
                  {(cats.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
            </div>
            <div className="flex flex-wrap gap-6 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-ink" checked={form.is_active} onChange={set('is_active')} /> Tampilkan di toko</label>
              <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-ink" checked={form.is_featured} onChange={set('is_featured')} /> Produk unggulan</label>
            </div>
          </section>

          <section className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl">Ukuran, warna & stok</h2>
                <p className="text-xs text-ink/50">Satu baris = satu kombinasi ukuran + warna. Warna boleh dikosongkan.</p>
              </div>
              <div className="flex gap-2">
                <button type="button" className="btn btn-outline btn-sm" onClick={addSizeRange}>Isi ukuran 39–44</button>
                <button type="button" className="btn btn-outline btn-sm" onClick={addVariant}><Plus className="h-3.5 w-3.5" /> Tambah baris</button>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <div className="hidden grid-cols-[1fr_1.4fr_1fr_40px] gap-2 px-1 text-xs font-semibold uppercase tracking-wider text-ink/50 sm:grid">
                <span>Ukuran</span><span>Warna</span><span>Stok</span><span />
              </div>
              {form.variants.map((v, i) => (
                <div key={v.id || i} className="grid grid-cols-[1fr_1.4fr_1fr_40px] gap-2">
                  <input aria-label="Ukuran" className="input" value={v.size} onChange={(e) => setVariant(i, 'size', e.target.value)} placeholder="40" maxLength={10} />
                  <input aria-label="Warna" className="input" value={v.color} onChange={(e) => setVariant(i, 'color', e.target.value)} placeholder="Hitam" maxLength={40} />
                  <input aria-label="Stok" type="number" min="0" className="input" value={v.stock} onChange={(e) => setVariant(i, 'stock', e.target.value)} />
                  <button type="button" onClick={() => removeVariant(i)} className="grid place-items-center rounded-xl text-red-600 hover:bg-red-50" aria-label="Hapus varian"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
            {errors.variants && (
              <ul className="mt-3 list-disc space-y-0.5 pl-5 text-xs text-red-600">{errors.variants.map((m) => <li key={m}>{m}</li>)}</ul>
            )}
          </section>
        </div>

        <section className="card h-fit space-y-4 p-6">
          <div>
            <h2 className="font-display text-2xl">Foto produk</h2>
            <p className="text-xs text-ink/50">JPG, PNG, atau WebP · maks {MAX_IMAGE_BYTES / 1024 / 1024} MB. Disimpan di Supabase Storage.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {form.images.map((im, idx) => (
              <div key={im.id || im.preview} className={cx('group relative overflow-hidden rounded-xl border-2', im.is_primary ? 'border-brass' : 'border-ink/10')}>
                <ShoeImage src={im.preview || im.url} alt={`Foto ${idx + 1}`} className="aspect-square w-full" />
                {im.is_primary && <span className="absolute left-1.5 top-1.5 rounded-full bg-brass px-2 py-0.5 text-[10px] font-bold uppercase text-white">Utama</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-ink/80 to-transparent p-1.5 pt-6 opacity-100 sm:opacity-0 sm:transition sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <button type="button" onClick={() => makePrimary(idx)} className="rounded-full bg-white/90 p-1.5" aria-label="Jadikan foto utama" title="Jadikan utama"><Star className="h-3.5 w-3.5" /></button>
                  <label className="cursor-pointer rounded-full bg-white/90 p-1.5" title="Ganti foto" aria-label="Ganti foto">
                    <ImagePlus className="h-3.5 w-3.5" />
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) replaceImage(idx, f) }} />
                  </label>
                  <button type="button" onClick={() => removeImage(idx)} className="rounded-full bg-white/90 p-1.5 text-red-600" aria-label="Hapus foto" title="Hapus"><X className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>

          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={onFiles} />
          <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-outline w-full border-dashed"><ImagePlus className="h-4 w-4" /> Unggah foto</button>
          {form.images.length === 0 && <p className="text-xs text-ink/50">Belum ada foto. Produk akan memakai gambar pengganti.</p>}
        </section>
      </div>

      <div className="sticky bottom-0 -mx-4 flex justify-end gap-3 border-t border-ink/10 bg-bone-100/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8">
        <Link to="/admin/products" className="btn btn-outline">Batal</Link>
        <button className="btn btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />} {isEdit ? 'Simpan perubahan' : 'Simpan produk'}</button>
      </div>
    </form>
  )
}
