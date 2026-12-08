import { useMemo, useState } from 'react'
import { Eye, Search, Users } from 'lucide-react'
import { EmptyState, ErrorState, Modal, OrderStatusBadge, PageLoader, PaymentStatusBadge } from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { listCustomerOrders, listCustomers } from '../../services/admin'
import { dateOnly, dateTime, rupiah } from '../../utils/format'

export default function AdminCustomers() {
  useDocumentTitle('Pelanggan · Admin')
  const { data, loading, error, reload } = useAsync(listCustomers, [])
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState(null)

  const history = useAsync(() => (selected ? listCustomerOrders(selected.id) : Promise.resolve([])), [selected?.id])

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (data || []).filter((c) => !s || (c.full_name || '').toLowerCase().includes(s) || (c.email || '').toLowerCase().includes(s) || (c.phone || '').includes(s))
  }, [data, q])

  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-4xl">Pelanggan</h1><p className="text-sm text-ink/60">Data pelanggan terdaftar dan riwayat pembelian mereka.</p></div>

      <div className="card overflow-hidden">
        <div className="border-b border-ink/10 p-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
            <input className="input pl-10" placeholder="Cari nama, email, telepon…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari pelanggan" />
          </div>
        </div>
        {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : rows.length === 0 ? (
          <EmptyState icon={Users} title="Belum ada pelanggan" description="Pelanggan akan muncul setelah mendaftar lewat halaman toko." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="bg-bone-50"><th className="th">Nama</th><th className="th">Email</th><th className="th">Telepon</th><th className="th">Terdaftar</th><th className="th text-right">Pesanan</th><th className="th text-right">Total belanja</th><th className="th text-right">Riwayat</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {rows.map((c) => (
                  <tr key={c.id} className="hover:bg-bone-50">
                    <td className="td font-semibold">{c.full_name || '—'}</td>
                    <td className="td">{c.email}</td>
                    <td className="td">{c.phone || '—'}</td>
                    <td className="td">{dateOnly(c.created_at)}</td>
                    <td className="td text-right">{c.orderCount}</td>
                    <td className="td text-right font-semibold">{rupiah(c.spent)}</td>
                    <td className="td text-right"><button className="rounded-full p-2 hover:bg-ink/5" onClick={() => setSelected(c)} aria-label={`Riwayat ${c.full_name}`}><Eye className="h-4 w-4" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.full_name || 'Pelanggan'} size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="rounded-xl bg-bone-100 p-4 text-sm">
              <p>{selected.email} · {selected.phone || 'tanpa telepon'}</p>
              {selected.address && <p className="mt-1 whitespace-pre-line text-ink/60">{selected.address}</p>}
              <p className="mt-1 text-xs text-ink/50">Terdaftar {dateTime(selected.created_at)}</p>
            </div>
            <h3 className="font-display text-2xl">Riwayat pembelian</h3>
            {history.loading ? <PageLoader /> : history.error ? <ErrorState message={history.error} /> : history.data.length === 0 ? (
              <p className="text-sm text-ink/50">Belum ada pesanan.</p>
            ) : (
              <ul className="divide-y divide-ink/10 rounded-xl border border-ink/10">
                {history.data.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                    <div><p className="font-semibold">{o.order_number}</p><p className="text-xs text-ink/50">{dateTime(o.created_at)}</p></div>
                    <div className="flex items-center gap-2"><OrderStatusBadge status={o.status} /><PaymentStatusBadge status={o.payment_status} /><span className="w-28 text-right font-semibold">{rupiah(o.total)}</span></div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
