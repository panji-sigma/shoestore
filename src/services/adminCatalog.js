import { supabase, PRODUCT_BUCKET } from '../lib/supabase'
import { slugify } from '../utils/format'
import { validateImageFile } from '../utils/validators'

/* ============================ Kategori (CRUD) ============================ */

export async function saveCategory({ id, name, description }) {
  const clean = (name || '').trim()
  if (clean.length < 2) throw new Error('Nama kategori minimal 2 karakter')
  const payload = { name: clean, slug: slugify(clean), description: description?.trim() || null }
  if (!payload.slug) throw new Error('Nama kategori tidak valid')

  const res = id
    ? await supabase.from('categories').update(payload).eq('id', id).select().single()
    : await supabase.from('categories').insert(payload).select().single()
  if (res.error) {
    if (res.error.code === '23505') throw new Error('Nama kategori sudah digunakan')
    throw res.error
  }
  return res.data
}

export async function deleteCategory(id) {
  // products.category_id memakai ON DELETE SET NULL: produk tidak ikut terhapus.
  const { error } = await supabase.from('categories').delete().eq('id', id)
  if (error) throw error
}

export async function categoryProductCounts() {
  const { data, error } = await supabase.from('products').select('category_id')
  if (error) throw error
  return (data || []).reduce((acc, r) => {
    if (r.category_id) acc[r.category_id] = (acc[r.category_id] || 0) + 1
    return acc
  }, {})
}

/* ============================ Storage (foto) ============================= */

const extOf = (type) => (type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg')

export async function uploadProductImage(productId, file) {
  const problem = validateImageFile(file)
  if (problem) throw new Error(problem)

  const path = `products/${productId}/${crypto.randomUUID()}.${extOf(file.type)}`
  const { error } = await supabase.storage.from(PRODUCT_BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw error
  const { data } = supabase.storage.from(PRODUCT_BUCKET).getPublicUrl(path)
  return { path, url: data.publicUrl }
}

async function removeFromStorage(paths) {
  const list = paths.filter(Boolean)
  if (!list.length) return
  const { error } = await supabase.storage.from(PRODUCT_BUCKET).remove(list)
  if (error) console.warn('Gagal menghapus file storage', error)
}

/* ============================ Produk (CRUD) ============================== */

/**
 * Menyimpan produk (create/update) beserta varian & foto.
 * form: { id?, name, description, price, category_id, is_featured, is_active,
 *         variants: [{id?, size, color, stock}],
 *         images: [{id?, url, storage_path, is_primary, file?}] }
 */
export async function saveProduct(form) {
  const base = {
    name: form.name.trim(),
    description: (form.description || '').trim(),
    price: Number(form.price),
    category_id: form.category_id || null,
    is_featured: Boolean(form.is_featured),
    is_active: Boolean(form.is_active),
  }

  // Validasi file SEBELUM menulis apa pun ke database
  for (const img of form.images) {
    if (img.file) {
      const problem = validateImageFile(img.file)
      if (problem) throw new Error(problem)
    }
  }

  let productId = form.id
  const isNew = !productId

  if (isNew) {
    const slug = `${slugify(base.name) || 'produk'}-${Math.random().toString(36).slice(2, 6)}`
    const { data, error } = await supabase.from('products').insert({ ...base, slug }).select('id').single()
    if (error) throw error
    productId = data.id
  } else {
    const { error } = await supabase.from('products').update(base).eq('id', productId)
    if (error) throw error
  }

  const uploadedPaths = []
  try {
    /* ---- Varian ---- */
    const clean = form.variants.map((v) => ({
      id: v.id,
      size: String(v.size).trim(),
      color: String(v.color || '').trim(),
      stock: Number(v.stock),
    }))

    if (!isNew) {
      const keep = clean.filter((v) => v.id).map((v) => v.id)
      const { data: existing, error: e1 } = await supabase
        .from('product_variants')
        .select('id')
        .eq('product_id', productId)
      if (e1) throw e1
      const toDelete = existing.map((r) => r.id).filter((id) => !keep.includes(id))
      if (toDelete.length) {
        const { error } = await supabase.from('product_variants').delete().in('id', toDelete)
        if (error) throw error
      }
      for (const v of clean.filter((x) => x.id)) {
        const { error } = await supabase
          .from('product_variants')
          .update({ size: v.size, color: v.color, stock: v.stock })
          .eq('id', v.id)
        if (error) throw error
      }
    }
    const fresh = clean.filter((v) => !v.id).map((v) => ({
      product_id: productId,
      size: v.size,
      color: v.color,
      stock: v.stock,
    }))
    if (fresh.length) {
      const { error } = await supabase.from('product_variants').insert(fresh)
      if (error) throw error
    }

    /* ---- Foto ---- */
    if (!isNew) {
      const { data: existingImgs, error } = await supabase
        .from('product_images')
        .select('id, storage_path')
        .eq('product_id', productId)
      if (error) throw error
      const keepIds = form.images.filter((i) => i.id).map((i) => i.id)
      const removed = existingImgs.filter((i) => !keepIds.includes(i.id))
      if (removed.length) {
        const { error: delErr } = await supabase
          .from('product_images')
          .delete()
          .in('id', removed.map((r) => r.id))
        if (delErr) throw delErr
        await removeFromStorage(removed.map((r) => r.storage_path))
      }
    }

    for (let i = 0; i < form.images.length; i++) {
      const img = form.images[i]
      if (img.id) {
        const { error } = await supabase
          .from('product_images')
          .update({ is_primary: Boolean(img.is_primary), position: i })
          .eq('id', img.id)
        if (error) throw error
      } else if (img.file) {
        const up = await uploadProductImage(productId, img.file)
        uploadedPaths.push(up.path)
        const { error } = await supabase.from('product_images').insert({
          product_id: productId,
          url: up.url,
          storage_path: up.path,
          is_primary: Boolean(img.is_primary),
          position: i,
        })
        if (error) throw error
      }
    }

    // Pastikan tepat satu foto utama
    const { data: finalImgs } = await supabase
      .from('product_images')
      .select('id, is_primary')
      .eq('product_id', productId)
      .order('position')
    if (finalImgs?.length) {
      const primaries = finalImgs.filter((i) => i.is_primary)
      if (primaries.length === 0) {
        await supabase.from('product_images').update({ is_primary: true }).eq('id', finalImgs[0].id)
      } else if (primaries.length > 1) {
        await supabase
          .from('product_images')
          .update({ is_primary: false })
          .in('id', primaries.slice(1).map((p) => p.id))
      }
    }
  } catch (err) {
    // Rollback untuk produk baru supaya tidak meninggalkan data setengah jadi
    if (isNew) {
      await supabase.from('products').delete().eq('id', productId)
    }
    await removeFromStorage(uploadedPaths)
    if (err?.code === '23505') throw new Error('Kombinasi ukuran & warna duplikat')
    throw err
  }

  return productId
}

export async function deleteProduct(id) {
  const { data: imgs } = await supabase.from('product_images').select('storage_path').eq('product_id', id)
  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) throw error
  // Riwayat pesanan tetap aman: order_items menyimpan snapshot nama/harga.
  await removeFromStorage((imgs || []).map((i) => i.storage_path))
}

export async function setProductActive(id, isActive) {
  const { error } = await supabase.from('products').update({ is_active: isActive }).eq('id', id)
  if (error) throw error
}

/* ===================== Pembersihan file tidak terpakai ==================== */

async function listAll(prefix) {
  const { data, error } = await supabase.storage.from(PRODUCT_BUCKET).list(prefix, { limit: 1000 })
  if (error) throw error
  const out = []
  for (const item of data || []) {
    if (item.id) out.push(`${prefix}/${item.name}`)
    else out.push(...(await listAll(`${prefix}/${item.name}`)))
  }
  return out
}

/** Hapus file di bucket yang tidak lagi direferensikan oleh product_images. */
export async function cleanupOrphanFiles() {
  const files = await listAll('products')
  const { data, error } = await supabase.from('product_images').select('storage_path').not('storage_path', 'is', null)
  if (error) throw error
  const used = new Set((data || []).map((r) => r.storage_path))
  const orphans = files.filter((f) => !used.has(f))
  if (orphans.length) {
    const { error: rmErr } = await supabase.storage.from(PRODUCT_BUCKET).remove(orphans)
    if (rmErr) throw rmErr
  }
  return orphans.length
}
