import { supabase } from '../lib/supabase'

const ORDER_SELECT = `
  id, order_number, status, payment_method, payment_status, recipient_name, phone, address,
  notes, total, created_at, user_id,
  profile:profiles(id, full_name, email, phone),
  items:order_items(id, product_name, size, color, unit_price, quantity, image_url),
  payment:payments(id, method, amount, status, paid_at)
`

const normalize = (o) => (o ? { ...o, total: Number(o.total), payment: Array.isArray(o.payment) ? o.payment[0] : o.payment } : o)

/* ---------------- Customer ---------------- */

export async function placeOrder({ name, phone, address, paymentMethod, notes }) {
  const { data, error } = await supabase.rpc('place_order', {
    p_name: name,
    p_phone: phone,
    p_address: address,
    p_payment_method: paymentMethod,
    p_notes: notes || null,
  })
  if (error) throw error
  return data // uuid pesanan
}

export async function listMyOrders(userId) {
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(normalize)
}

export async function getOrder(id) {
  const { data, error } = await supabase.from('orders').select(ORDER_SELECT).eq('id', id).maybeSingle()
  if (error) throw error
  return normalize(data)
}

export async function cancelMyOrder(id) {
  const { error } = await supabase.rpc('cancel_my_order', { p_order_id: id })
  if (error) throw error
}

/* ---------------- Admin ---------------- */

export async function adminListOrders() {
  const { data, error } = await supabase.from('orders').select(ORDER_SELECT).order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(normalize)
}

export async function adminSetStatus(id, status) {
  const { error } = await supabase.rpc('admin_update_order_status', { p_order_id: id, p_status: status })
  if (error) throw error
}

export async function adminConfirmPayment(id) {
  const { error } = await supabase.rpc('admin_confirm_payment', { p_order_id: id })
  if (error) throw error
}

export async function adminDeleteOrder(id) {
  // RLS hanya mengizinkan penghapusan pesanan berstatus 'dibatalkan'
  const { data, error } = await supabase.from('orders').delete().eq('id', id).select('id')
  if (error) throw error
  if (!data?.length) throw new Error('Hanya pesanan berstatus Dibatalkan yang dapat dihapus')
}
