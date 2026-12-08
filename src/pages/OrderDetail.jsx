import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { CheckCircle2, ChevronLeft } from 'lucide-react'
import ShoeImage from '../components/ShoeImage'
import { ConfirmModal, EmptyState, ErrorState, OrderStatusBadge, PageLoader, PaymentStatusBadge } from '../components/ui'
import { useAsync } from '../hooks/useAsync'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useToast } from '../contexts/ToastContext'
import { STORE } from '../config/store'
import { cancelMyOrder, getOrder } from '../services/orders'
import { cx, dateTime, errMsg, ORDER_STATUS, PAYMENT_METHODS, rupiah } from '../utils/format'

const FLOW = ['pending', 'diproses', 'dikirim', 'selesai']

export default function OrderDetail() {
  const { id } = useParams()
  const { state } = useLocation()
  const toast = useToast()
  const { data: order, loading, error, reload } = useAsync(() => getOrder(id), [id])
  useDocumentTitle(order ? `Pesanan ${order.order_number}` : 'Pesanan')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)

  if (loading) return <PageLoader />
  if (error) return <div className="container-page"><ErrorState message={error} onRetry={reload} /></div>
  if (!order) return <div className="container-page"><EmptyState title="Pesanan tidak ditemukan" action={<Link to="/account" className="btn btn-primary">Ke pesanan saya</Link>} /></div>

  const cancelled = order.status === 'dibatalkan'
  const stepIdx = FLOW.indexOf(order.status)
  const needsTransfer = order.payment_method === 'bank_transfer' && order.payment_status === 'pending' && !cancelled

  const cancel = async () => {
    setBusy(true)
    try {
      await cancelMyOrder(order.id)
      toast.success('Pesanan dibatalkan, stok dikembalikan')
      setConfirm(false)
      reload()
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container-page max-w-4xl py-10">
      <Link to="/account" className="inline-flex items-center gap-1 text-sm text-ink/60 hover:text-ink"><ChevronLeft className="h-4 w-4" /> Pesanan saya</Link>

      {state?.justOrdered && (
        <div className="mt-4 flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Terima kasih! Pesanan Anda tercatat.</p>
            <p>Anda dapat memantau statusnya di halaman ini atau di menu Akun.</p>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Pesanan</p>
          <h1 className="font-display text-4xl sm:text-5xl">{order.order_number}</h1>
          <p className="mt-1 text-sm text-ink/60">{dateTime(order.created_at)}</p>
        </div>
        <div className="flex gap-2"><OrderStatusBadge status={order.status} /><PaymentStatusBadge status={order.payment_status} /></div>
      </div>

      {/* Timeline */}
      <div className="card mt-6 p-6">
        {cancelled ? (
          <p className="text-sm text-red-700">Pesanan ini dibatalkan. Stok produk telah dikembalikan.</p>
        ) : (
          <ol className="grid grid-cols-4 gap-2" aria-label="Status pesanan">
            {FLOW.map((s, i) => (
              <li key={s} className="text-center">
                <div className={cx('mx-auto h-1.5 rounded-full', i <= stepIdx ? 'bg-ink' : 'bg-bone-300')} />
                <p className={cx('mt-2 text-xs font-semibold', i <= stepIdx ? 'text-ink' : 'text-ink/40')}>{ORDER_STATUS[s].label}</p>
              </li>
            ))}
          </ol>
        )}
      </div>

      {needsTransfer && (
        <div className="mt-4 rounded-2xl border border-brass/40 bg-brass-100 p-5 text-sm">
          <p className="font-semibold">Instruksi transfer manual</p>
          <p className="mt-1">Transfer <strong>{rupiah(order.total)}</strong> ke {STORE.bank.bankName} — {STORE.bank.accountNumber} a.n. {STORE.bank.accountHolder}. Admin akan mengonfirmasi pembayaran setelah diterima.</p>
        </div>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_300px]">
        <div className="card divide-y divide-ink/10">
          {order.items.map((it) => (
            <div key={it.id} className="flex gap-4 p-4">
              <ShoeImage src={it.image_url} alt="" className="h-16 w-20 rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{it.product_name}</p>
                <p className="text-xs text-ink/50">Ukuran {it.size}{it.color && ` · ${it.color}`} · {rupiah(it.unit_price)} × {it.quantity}</p>
              </div>
              <p className="font-semibold">{rupiah(it.unit_price * it.quantity)}</p>
            </div>
          ))}
          <div className="flex justify-between p-4 text-base font-bold"><span>Total</span><span>{rupiah(order.total)}</span></div>
        </div>

        <div className="space-y-4">
          <div className="card p-5 text-sm">
            <p className="label">Pengiriman</p>
            <p className="font-semibold">{order.recipient_name}</p>
            <p className="text-ink/60">{order.phone}</p>
            <p className="mt-1 whitespace-pre-line text-ink/60">{order.address}</p>
            {order.notes && <p className="mt-2 text-xs text-ink/50">Catatan: {order.notes}</p>}
          </div>
          <div className="card p-5 text-sm">
            <p className="label">Pembayaran</p>
            <p className="font-semibold">{PAYMENT_METHODS[order.payment_method]?.label}</p>
            {order.payment?.paid_at && <p className="text-ink/60">Dibayar {dateTime(order.payment.paid_at)}</p>}
          </div>
          {order.status === 'pending' && (
            <button className="btn btn-outline w-full text-red-600" onClick={() => setConfirm(true)}>Batalkan pesanan</button>
          )}
        </div>
      </div>

      <ConfirmModal open={confirm} title="Batalkan pesanan?" message="Pesanan akan dibatalkan dan stok dikembalikan. Tindakan ini tidak dapat diurungkan." confirmLabel="Ya, batalkan" loading={busy} onConfirm={cancel} onClose={() => setConfirm(false)} />
    </div>
  )
}
