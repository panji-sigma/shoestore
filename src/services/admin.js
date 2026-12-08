import { supabase } from '../lib/supabase'

/* ---------------- Dashboard ---------------- */

export async function getDashboardStats() {
  const { data, error } = await supabase.rpc('dashboard_stats')
  if (error) throw error
  return data
}

export async function getLowStock(threshold = 5, limit = 8) {
  const { data, error } = await supabase
    .from('product_variants')
    .select('id, size, color, stock, product:products(id, name)')
    .lte('stock', threshold)
    .order('stock', { ascending: true })
    .limit(limit)
  if (error) throw error
  return data || []
}

export async function getRecentOrders(limit = 6) {
  const { data, error } = await supabase
    .from('orders')
    .select('id, order_number, status, payment_status, total, created_at, profile:profiles(full_name, email)')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return (data || []).map((o) => ({ ...o, total: Number(o.total) }))
}

/* ---------------- Laporan ---------------- */

export async function getReport({ from, to, group }) {
  const [summary, series, top] = await Promise.all([
    supabase.rpc('report_summary', { p_from: from, p_to: to }),
    supabase.rpc('report_sales_series', { p_from: from, p_to: to, p_group: group }),
    supabase.rpc('report_top_products', { p_from: from, p_to: to, p_limit: 10 }),
  ])
  for (const r of [summary, series, top]) if (r.error) throw r.error
  return {
    summary: summary.data,
    series: (series.data || []).map((r) => ({ ...r, orders: Number(r.orders), revenue: Number(r.revenue) })),
    top: (top.data || []).map((r) => ({ ...r, quantity: Number(r.quantity), revenue: Number(r.revenue) })),
  }
}

/* ---------------- Pelanggan ---------------- */

export async function listCustomers() {
  const [profiles, orders] = await Promise.all([
    supabase.from('profiles').select('id, full_name, email, phone, address, created_at').eq('role', 'customer').order('created_at', { ascending: false }),
    supabase.from('orders').select('user_id, total, status, payment_status'),
  ])
  if (profiles.error) throw profiles.error
  if (orders.error) throw orders.error

  const agg = {}
  for (const o of orders.data || []) {
    const a = (agg[o.user_id] ||= { orders: 0, spent: 0 })
    a.orders += 1
    if (o.payment_status === 'paid' && o.status !== 'dibatalkan') a.spent += Number(o.total)
  }
  return (profiles.data || []).map((p) => ({ ...p, orderCount: agg[p.id]?.orders || 0, spent: agg[p.id]?.spent || 0 }))
}

export async function listCustomerOrders(userId) {
  const { data, error } = await supabase
    .from('orders')
    .select('id, order_number, status, payment_status, total, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map((o) => ({ ...o, total: Number(o.total) }))
}
