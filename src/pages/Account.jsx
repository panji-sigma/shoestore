import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PackageOpen } from 'lucide-react'
import { EmptyState, ErrorState, Field, OrderStatusBadge, PageLoader, PaymentStatusBadge, Spinner } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useAsync } from '../hooks/useAsync'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { listMyOrders } from '../services/orders'
import { cx, dateTime, errMsg, rupiah } from '../utils/format'
import { validateProfile } from '../utils/validators'

export default function Account() {
  useDocumentTitle('Akun saya')
  const { user, profile, updateProfile } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState('orders')

  const [form, setForm] = useState({ full_name: '', phone: '', address: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (profile) setForm({ full_name: profile.full_name || '', phone: profile.phone || '', address: profile.address || '' })
  }, [profile])

  const orders = useAsync(() => listMyOrders(user.id), [user.id])

  const save = async (e) => {
    e.preventDefault()
    const er = validateProfile(form)
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    try {
      await updateProfile(form)
      toast.success('Profil diperbarui')
    } catch (err) {
      toast.error(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container-page max-w-4xl py-10">
      <p className="eyebrow">Akun</p>
      <h1 className="mt-1 font-display text-5xl">Halo, {profile?.full_name?.split(' ')[0] || 'Pelanggan'}</h1>

      <div className="mt-6 inline-flex rounded-full bg-bone-200 p-1" role="tablist">
        {[['orders', 'Riwayat pesanan'], ['profile', 'Profil']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('rounded-full px-5 py-2 text-sm font-semibold transition', tab === k ? 'bg-ink text-white' : 'text-ink/60 hover:text-ink')}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="mt-6">
          {orders.loading ? <PageLoader /> : orders.error ? <ErrorState message={orders.error} onRetry={orders.reload} /> : orders.data.length === 0 ? (
            <EmptyState icon={PackageOpen} title="Belum ada pesanan" description="Pesanan Anda akan tampil di sini." action={<Link to="/products" className="btn btn-primary">Mulai belanja</Link>} />
          ) : (
            <ul className="space-y-3">
              {orders.data.map((o) => (
                <li key={o.id}>
                  <Link to={`/orders/${o.id}`} className="card block p-5 transition hover:border-ink/30">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{o.order_number}</p>
                      <div className="flex gap-2"><OrderStatusBadge status={o.status} /><PaymentStatusBadge status={o.payment_status} /></div>
                    </div>
                    <div className="mt-2 flex items-end justify-between gap-3 text-sm">
                      <p className="text-ink/60">{dateTime(o.created_at)} · {o.items.reduce((s, i) => s + i.quantity, 0)} item</p>
                      <p className="font-bold">{rupiah(o.total)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={save} className="card mt-6 max-w-xl space-y-5 p-6" noValidate>
          <Field label="Email"><input className="input" value={user.email} disabled /></Field>
          <Field label="Nama lengkap" error={errors.full_name}>
            <input className={cx('input', errors.full_name && 'input-error')} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </Field>
          <Field label="Nomor telepon" error={errors.phone}>
            <input type="tel" className={cx('input', errors.phone && 'input-error')} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="081234567890" />
          </Field>
          <Field label="Alamat" error={errors.address} hint="Dipakai untuk mengisi otomatis saat checkout.">
            <textarea rows={3} className={cx('input', errors.address && 'input-error')} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <button className="btn btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />} Simpan perubahan</button>
        </form>
      )}
    </div>
  )
}
