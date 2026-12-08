import { useMemo, useState } from 'react'
import { BadgeCheck, Eye, Search, ShoppingCart, Trash2 } from 'lucide-react'
import ShoeImage from '../../components/ShoeImage'
import { ConfirmModal, EmptyState, ErrorState, Modal, OrderStatusBadge, PageLoader, PaymentStatusBadge, Spinner } from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useToast } from '../../contexts/ToastContext'
import { adminConfirmPayment, adminDeleteOrder, adminListOrders, adminSetStatus } from '../../services/orders'
import { cx, dateTime, errMsg, ORDER_STATUS, ORDER_STATUS_LIST, PAYMENT_METHODS, rupiah } from '../../utils/format'

export default function AdminOrders() {
  useDocumentTitle('Pesanan · Admin')
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(adminListOrders, [])
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [delTarget, setDelTarget] = useState(null)

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (data || []).filter(
      (o) =>
        (!status || o.status === status) &&
        (!s || o.order_number.toLowerCase().includes(s) || o.recipient_name.toLowerCase().includes(s) || (o.profile?.email || '').toLowerCase().includes(s)),
    )
  }, [data, q, status])

  const selected = (data || []).find((o) => o.id === selectedId)

  const act = async (fn, okMsg) => {
    setBusy(true)
    try {
      await fn()
      toast.success(okMsg)
      await reload()
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const removeOrder = async () => {
    setBusy(true)
    try {
      await adminDeleteOrder(delTarget.id)
      toast.success('Pesanan dihapus')
      setDelTarget(null)
      setSelectedId(null)
      reload()
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const counts = useMemo(() => (data || []).reduce((a, o) => ({ ...a, [o.status]: (a[o.status] || 0) + 1 }), {}), [data])

  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-4xl">Pesanan</h1><p className="text-sm text-ink/60">Proses pesanan, konfirmasi pembayaran, dan perbarui status.</p></div>

      <div className="flex flex-wrap gap-2">
        <button onClick={() => setStatus('')} className={cx('rounded-full border px-4 py-1.5 text-sm font-semibold', !status ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white')}>Semua ({data?.length || 0})</button>
        {ORDER_STATUS_LIST.map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={cx('rounded-full border px-4 py-1.5 text-sm font-semibold', status === s ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white')}>{ORDER_STATUS[s].label} ({counts[s] || 0})</button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-ink/10 p-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
            <input className="input pl-10" placeholder="No. pesanan, nama, atau email…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari pesanan" />
          </div>
        </div>
        {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : rows.length === 0 ? (
          <EmptyState icon={ShoppingCart} title="Tidak ada pesanan" description="Pesanan yang cocok dengan filter akan tampil di sini." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="bg-bone-50"><th className="th">Pesanan</th><th className="th">Pelanggan</th><th className="th">Status</th><th className="th">Pembayaran</th><th className="th text-right">Total</th><th className="th text-right">Detail</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {rows.map((o) => (
                  <tr key={o.id} className="hover:bg-bone-50">
                    <td className="td font-semibold">{o.order_number}<p className="text-xs font-normal text-ink/50">{dateTime(o.created_at)}</p></td>
                    <td className="td">{o.recipient_name}<p className="text-xs text-ink/50">{o.profile?.email}</p></td>
                    <td className="td"><OrderStatusBadge status={o.status} /></td>
                    <td className="td"><PaymentStatusBadge status={o.payment_status} /></td>
                    <td className="td text-right font-semibold">{rupiah(o.total)}</td>
                    <td className="td text-right"><button className="rounded-full p-2 hover:bg-ink/5" onClick={() => setSelectedId(o.id)} aria-label={`Detail ${o.order_number}`}><Eye className="h-4 w-4" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelectedId(null)} title={selected?.order_number || ''} size="lg">
        {selected && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2"><OrderStatusBadge status={selected.status} /><PaymentStatusBadge status={selected.payment_status} /></div>
              <p className="text-xs text-ink/50">{dateTime(selected.created_at)}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-bone-100 p-4 text-sm">
                <p className="label">Pelanggan (akun)</p>
                <p className="font-semibold">{selected.profile?.full_name || '-'}</p>
                <p className="text-ink/60">{selected.profile?.email}</p>
                <p className="text-ink/60">{selected.profile?.phone}</p>
              </div>
              <div className="rounded-xl bg-bone-100 p-4 text-sm">
                <p className="label">Pengiriman</p>
                <p className="font-semibold">{selected.recipient_name} · {selected.phone}</p>
                <p className="whitespace-pre-line text-ink/60">{selected.address}</p>
                {selected.notes && <p className="mt-1 text-xs text-ink/50">Catatan: {selected.notes}</p>}
              </div>
            </div>

            <div className="divide-y divide-ink/10 rounded-xl border border-ink/10">
              {selected.items.map((it) => (
                <div key={it.id} className="flex items-center gap-3 p-3">
                  <ShoeImage src={it.image_url} alt="" className="h-12 w-16 rounded-lg" />
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{it.product_name}</p><p className="text-xs text-ink/50">Ukuran {it.size}{it.color && ` · ${it.color}`} · {rupiah(it.unit_price)} × {it.quantity}</p></div>
                  <p className="text-sm font-semibold">{rupiah(it.unit_price * it.quantity)}</p>
                </div>
              ))}
              <div className="flex justify-between p-3 text-sm font-bold"><span>Total</span><span>{rupiah(selected.total)}</span></div>
            </div>

            <div className="rounded-xl border border-ink/10 p-4 text-sm">
              <p className="label">Pembayaran</p>
              <p className="font-semibold">{PAYMENT_METHODS[selected.payment_method]?.label}</p>
              {selected.payment?.paid_at && <p className="text-ink/60">Dibayar {dateTime(selected.payment.paid_at)}</p>}
              {selected.payment_status === 'pending' && selected.status !== 'dibatalkan' && (
                <button className="btn btn-accent btn-sm mt-3" disabled={busy} onClick={() => act(() => adminConfirmPayment(selected.id), 'Pembayaran dikonfirmasi')}>
                  {busy ? <Spinner className="h-4 w-4 text-white" /> : <BadgeCheck className="h-4 w-4" />} Konfirmasi pembayaran
                </button>
              )}
            </div>

            <div>
              <p className="label">Ubah status pesanan</p>
              {selected.status === 'dibatalkan' ? (
                <p className="text-sm text-ink/60">Pesanan dibatalkan dan tidak dapat diubah lagi.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {ORDER_STATUS_LIST.map((s) => (
                    <button
                      key={s}
                      disabled={busy || s === selected.status || (s === 'dibatalkan' && selected.status === 'selesai')}
                      onClick={() => act(() => adminSetStatus(selected.id, s), `Status diubah ke ${ORDER_STATUS[s].label}`)}
                      className={cx('rounded-full border px-4 py-1.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40', s === selected.status ? 'border-ink bg-ink text-white' : s === 'dibatalkan' ? 'border-red-300 text-red-700 hover:bg-red-50' : 'border-ink/15 hover:border-ink')}
                    >
                      {ORDER_STATUS[s].label}
                    </button>
                  ))}
                </div>
              )}
              <p className="mt-2 text-xs text-ink/50">Membatalkan pesanan otomatis mengembalikan stok.</p>
            </div>

            {selected.status === 'dibatalkan' && (
              <button className="btn btn-outline btn-sm text-red-600" onClick={() => setDelTarget(selected)}><Trash2 className="h-4 w-4" /> Hapus pesanan</button>
            )}
          </div>
        )}
      </Modal>

      <ConfirmModal open={Boolean(delTarget)} title="Hapus pesanan?" message={`Pesanan ${delTarget?.order_number} akan dihapus permanen dari database.`} loading={busy} onConfirm={removeOrder} onClose={() => setDelTarget(null)} />
    </div>
  )
}
