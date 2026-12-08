import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Banknote, Package, ShoppingCart, Users } from 'lucide-react'
import { ErrorState, OrderStatusBadge, PageLoader, StatCard } from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { getDashboardStats, getLowStock, getRecentOrders, getReport } from '../../services/admin'
import { STORE } from '../../config/store'
import { daysAgo, dateTime, rupiah, shortDate, toISODate } from '../../utils/format'

const compact = (n) => new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(n)

// Isi hari tanpa penjualan dengan 0 agar grafik kontinu
function fillDays(series, from, to) {
  const map = new Map(series.map((r) => [r.period, r]))
  const out = []
  for (let d = new Date(from + 'T00:00:00'); toISODate(d) <= to; d.setDate(d.getDate() + 1)) {
    const key = toISODate(d)
    out.push({ period: key, revenue: map.get(key)?.revenue || 0, orders: map.get(key)?.orders || 0 })
  }
  return out
}

export default function Dashboard() {
  useDocumentTitle('Dashboard')
  const { data, loading, error, reload } = useAsync(async () => {
    const from = daysAgo(13)
    const to = toISODate(new Date())
    const [stats, report, allTime, recent, low] = await Promise.all([
      getDashboardStats(),
      getReport({ from, to, group: 'day' }),
      getReport({ from: '2000-01-01', to, group: 'month' }),
      getRecentOrders(6),
      getLowStock(STORE.lowStockThreshold, 8),
    ])
    return { stats, chart: fillDays(report.series, from, to), top: allTime.top.slice(0, 5), recent, low }
  }, [])

  if (loading) return <PageLoader />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const { stats, chart, top, recent, low } = data
  const stock = [
    { name: 'Aman (>5)', value: stats.variants_ok, color: '#0b0b0c' },
    { name: 'Menipis (1–5)', value: stats.variants_low, color: '#b4894a' },
    { name: 'Habis', value: stats.variants_out, color: '#dc2626' },
  ]
  const maxTop = Math.max(1, ...top.map((t) => t.quantity))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl">Dashboard</h1>
        <p className="text-sm text-ink/60">Ringkasan toko Anda.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Package} label="Total produk" value={stats.total_products} />
        <StatCard icon={Users} label="Total pelanggan" value={stats.total_customers} />
        <StatCard icon={ShoppingCart} label="Total pesanan" value={stats.total_orders} />
        <StatCard icon={Banknote} label="Total pendapatan" value={rupiah(stats.total_revenue)} hint="Pesanan lunas, tidak dibatalkan" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-6 xl:col-span-2">
          <h2 className="font-display text-2xl">Penjualan 14 hari terakhir</h2>
          <div className="mt-4 h-72" role="img" aria-label="Grafik pendapatan harian 14 hari terakhir">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart} margin={{ left: 0, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#b4894a" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#b4894a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#0b0b0c" strokeOpacity={0.07} vertical={false} />
                <XAxis dataKey="period" tickFormatter={shortDate} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis tickFormatter={compact} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={44} />
                <Tooltip formatter={(v) => [rupiah(v), 'Pendapatan']} labelFormatter={shortDate} />
                <Area type="monotone" dataKey="revenue" stroke="#b4894a" strokeWidth={2.5} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="font-display text-2xl">Statistik stok</h2>
          <p className="text-xs text-ink/50">{stats.total_stock} pasang total · per varian ukuran</p>
          <div className="relative mt-2 h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stock} dataKey="value" innerRadius={50} outerRadius={72} paddingAngle={2} stroke="none">
                  {stock.map((s) => <Cell key={s.name} fill={s.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="space-y-1.5 text-sm">
            {stock.map((s) => (
              <li key={s.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.name}</span>
                <strong>{s.value}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-6">
          <h2 className="font-display text-2xl">Produk terlaris</h2>
          {top.length === 0 ? <p className="mt-4 text-sm text-ink/50">Belum ada penjualan lunas.</p> : (
            <ul className="mt-4 space-y-4">
              {top.map((t) => (
                <li key={t.product_name}>
                  <div className="flex justify-between text-sm"><span className="truncate pr-2 font-semibold">{t.product_name}</span><span className="text-ink/60">{t.quantity} terjual</span></div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-bone-200"><div className="h-full rounded-full bg-brass" style={{ width: `${(t.quantity / maxTop) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between p-6 pb-3">
            <h2 className="font-display text-2xl">Pesanan terbaru</h2>
            <Link to="/admin/orders" className="text-sm font-semibold hover:text-brass-600">Lihat semua →</Link>
          </div>
          {recent.length === 0 ? <p className="px-6 pb-6 text-sm text-ink/50">Belum ada pesanan.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-y border-ink/10 bg-bone-50"><th className="th">No. pesanan</th><th className="th">Pelanggan</th><th className="th">Status</th><th className="th text-right">Total</th></tr></thead>
                <tbody className="divide-y divide-ink/5">
                  {recent.map((o) => (
                    <tr key={o.id}>
                      <td className="td font-semibold">{o.order_number}<p className="text-xs font-normal text-ink/50">{dateTime(o.created_at)}</p></td>
                      <td className="td">{o.profile?.full_name || o.profile?.email || '-'}</td>
                      <td className="td"><OrderStatusBadge status={o.status} /></td>
                      <td className="td text-right font-semibold">{rupiah(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className="card p-6">
        <h2 className="font-display text-2xl">Perlu restock</h2>
        {low.length === 0 ? <p className="mt-3 text-sm text-ink/50">Semua stok aman.</p> : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {low.map((v) => (
              <li key={v.id} className="flex items-center justify-between rounded-xl bg-bone-100 px-4 py-2.5 text-sm">
                <span className="min-w-0 truncate"><strong>{v.product?.name}</strong> <span className="text-ink/50">· {v.size}{v.color && ` · ${v.color}`}</span></span>
                <span className={v.stock === 0 ? 'font-bold text-red-600' : 'font-bold text-brass-600'}>{v.stock}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
