import { supabase } from '../lib/supabase'

const PRODUCT_SELECT = `
  id, name, slug, description, price, is_featured, is_active, created_at, category_id,
  category:categories(id, name, slug),
  images:product_images(id, url, storage_path, is_primary, position),
  variants:product_variants(id, size, color, stock)
`

// Tambahkan field turunan: gambar utama, total stok, rentang ukuran
export function decorate(p) {
  if (!p) return p
  const images = [...(p.images || [])].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.position - b.position,
  )
  const variants = [...(p.variants || [])].sort(
    (a, b) => (parseFloat(a.size) || 0) - (parseFloat(b.size) || 0) || a.size.localeCompare(b.size),
  )
  return {
    ...p,
    price: Number(p.price),
    images,
    variants,
    image: images[0]?.url || null,
    totalStock: variants.reduce((s, v) => s + v.stock, 0),
  }
}

const sanitize = (s) => String(s).replace(/[%,()*\\]/g, ' ').trim()

export async function listCategories() {
  const { data, error } = await supabase.from('categories').select('*').order('name')
  if (error) throw error
  return data
}

export async function listProducts({
  search,
  categoryId,
  minPrice,
  maxPrice,
  sort = 'newest',
  featured,
  limit,
  includeInactive = false,
} = {}) {
  let q = supabase.from('products').select(PRODUCT_SELECT)
  if (!includeInactive) q = q.eq('is_active', true)
  if (featured) q = q.eq('is_featured', true)
  if (categoryId) q = q.eq('category_id', categoryId)
  if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) q = q.gte('price', Number(minPrice))
  if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) q = q.lte('price', Number(maxPrice))
  if (search) {
    const s = sanitize(search)
    if (s) q = q.or(`name.ilike.%${s}%,description.ilike.%${s}%`)
  }
  if (sort === 'price_asc') q = q.order('price', { ascending: true })
  else if (sort === 'price_desc') q = q.order('price', { ascending: false })
  else q = q.order('created_at', { ascending: false })
  if (limit) q = q.limit(limit)

  const { data, error } = await q
  if (error) throw error
  return (data || []).map(decorate)
}

export async function getProductBySlug(slug) {
  const { data, error } = await supabase.from('products').select(PRODUCT_SELECT).eq('slug', slug).maybeSingle()
  if (error) throw error
  return decorate(data)
}

export async function getProductById(id) {
  const { data, error } = await supabase.from('products').select(PRODUCT_SELECT).eq('id', id).maybeSingle()
  if (error) throw error
  return decorate(data)
}
