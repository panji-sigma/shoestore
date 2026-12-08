import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

const CartCtx = createContext(null)

const CART_SELECT = `
  id,
  items:cart_items(
    id, quantity, created_at,
    variant:product_variants(
      id, size, color, stock,
      product:products(id, name, slug, price, is_active, images:product_images(url, is_primary, position))
    )
  )
`

function shape(row) {
  const items = (row?.items || [])
    .filter((i) => i.variant?.product)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    .map((i) => {
      const p = i.variant.product
      const img = [...(p.images || [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.position - b.position)[0]
      return {
        id: i.id,
        quantity: i.quantity,
        variantId: i.variant.id,
        size: i.variant.size,
        color: i.variant.color,
        stock: i.variant.stock,
        productId: p.id,
        name: p.name,
        slug: p.slug,
        price: Number(p.price),
        active: p.is_active,
        image: img?.url || null,
      }
    })
  return { cartId: row?.id ?? null, items }
}

export function CartProvider({ children }) {
  const { user } = useAuth()
  const [cartId, setCartId] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    if (!user) {
      setCartId(null)
      setItems([])
      return
    }
    setLoading(true)
    const { data, error } = await supabase.from('carts').select(CART_SELECT).eq('user_id', user.id).maybeSingle()
    setLoading(false)
    if (error) {
      console.error('Gagal memuat keranjang', error)
      return
    }
    const s = shape(data)
    setCartId(s.cartId)
    setItems(s.items)
  }, [user])

  useEffect(() => {
    refresh()
  }, [refresh])

  const ensureCart = async () => {
    if (cartId) return cartId
    const { data, error } = await supabase
      .from('carts')
      .upsert({ user_id: user.id }, { onConflict: 'user_id' })
      .select('id')
      .single()
    if (error) throw error
    setCartId(data.id)
    return data.id
  }

  const addItem = async (variant, qty = 1) => {
    if (!user) throw new Error('Silakan login terlebih dahulu')
    if (variant.stock <= 0) throw new Error('Stok ukuran ini habis')
    const id = await ensureCart()
    const existing = items.find((i) => i.variantId === variant.id)
    const wanted = (existing?.quantity || 0) + qty
    const next = Math.min(wanted, variant.stock, 99)

    if (existing) {
      const { error } = await supabase.from('cart_items').update({ quantity: next }).eq('id', existing.id)
      if (error) throw error
    } else {
      const { error } = await supabase.from('cart_items').insert({ cart_id: id, variant_id: variant.id, quantity: next })
      if (error) throw error
    }
    await refresh()
    return { capped: wanted > next }
  }

  const setQuantity = async (itemId, quantity) => {
    const it = items.find((i) => i.id === itemId)
    if (!it) return
    const q = Math.max(1, Math.min(quantity, it.stock, 99))
    // Optimistic
    setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, quantity: q } : i)))
    const { error } = await supabase.from('cart_items').update({ quantity: q }).eq('id', itemId)
    if (error) {
      await refresh()
      throw error
    }
  }

  const removeItem = async (itemId) => {
    setItems((prev) => prev.filter((i) => i.id !== itemId))
    const { error } = await supabase.from('cart_items').delete().eq('id', itemId)
    if (error) {
      await refresh()
      throw error
    }
  }

  const value = useMemo(() => {
    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0)
    const count = items.reduce((s, i) => s + i.quantity, 0)
    return { items, loading, subtotal, total: subtotal, count, addItem, setQuantity, removeItem, refresh }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, loading, cartId, user, refresh])

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>
}

export const useCart = () => useContext(CartCtx)
