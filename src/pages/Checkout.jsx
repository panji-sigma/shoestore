import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Field, PageLoader, Spinner } from '../components/ui'
import ShoeImage from '../components/ShoeImage'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'
import { useToast } from '../contexts/ToastContext'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { placeOrder } from '../services/orders'
import { cx, errMsg, PAYMENT_METHODS, rupiah } from '../utils/format'
import { validateCheckout } from '../utils/validators'

export default function Checkout() {
  useDocumentTitle('Checkout')
  const { profile } = useAuth()
  const { items, loading, total, refresh } = useCart()
  const toast = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({ name: '', phone: '', address: '', notes: '', paymentMethod: 'bank_transfer' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  // Isi otomatis dari profil (sekali, saat profil tersedia)
  useEffect(() => {
    if (!profile) return
    setForm((f) => ({
      ...f,
      name: f.name || profile.full_name || '',
      phone: f.phone || profile.phone || '',
      address: f.address || profile.address || '',
    }))
  }, [profile])

  if (loading && items.length === 0) return <PageLoader />
  if (items.length === 0 && !done) return <Navigate to="/cart" replace />

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const er = validateCheckout(form)
    setErrors(er)
    if (Object.keys(er).length) return

    setBusy(true)
    try {
      const id = await placeOrder({
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        paymentMethod: form.paymentMethod,
        notes: form.notes.trim(),
      })
      setDone(true)
      await refresh()
      toast.success('Pesanan berhasil dibuat')
      navigate(`/orders/${id}`, { replace: true, state: { justOrdered: true } })
    } catch (err) {
      toast.error(errMsg(err))
      await refresh() // stok mungkin berubah
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container-page py-10">
      <p className="eyebrow">Langkah terakhir</p>
      <h1 className="mt-1 font-display text-5xl">Checkout</h1>

      <form onSubmit={submit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-8">
          <section className="card space-y-5 p-6">
            <h2 className="font-display text-3xl">Alamat pengiriman</h2>
            <Field label="Nama penerima" error={errors.name}>
              <input className={cx('input', errors.name && 'input-error')} value={form.name} onChange={set('name')} autoComplete="name" />
            </Field>
            <Field label="Nomor telepon" error={errors.phone}>
              <input type="tel" className={cx('input', errors.phone && 'input-error')} value={form.phone} onChange={set('phone')} placeholder="081234567890" autoComplete="tel" />
            </Field>
            <Field label="Alamat lengkap" error={errors.address}>
              <textarea rows={3} className={cx('input', errors.address && 'input-error')} value={form.address} onChange={set('address')} placeholder="Jalan, nomor, kelurahan, kecamatan, kota, kode pos" autoComplete="street-address" />
            </Field>
            <Field label="Catatan (opsional)">
              <input className="input" value={form.notes} onChange={set('notes')} maxLength={500} />
            </Field>
          </section>

          <section className="card p-6">
            <h2 className="font-display text-3xl">Metode pembayaran</h2>
            <div className="mt-4 space-y-3">
              {Object.entries(PAYMENT_METHODS).map(([key, m]) => (
                <label key={key} className={cx('flex cursor-pointer gap-3 rounded-xl border p-4', form.paymentMethod === key ? 'border-ink bg-bone-100' : 'border-ink/15 hover:border-ink/40')}>
                  <input type="radio" name="pay" className="mt-1 accent-ink" checked={form.paymentMethod === key} onChange={() => setForm({ ...form, paymentMethod: key })} />
                  <span>
                    <span className="block text-sm font-semibold">{m.label}</span>
                    <span className="block text-xs text-ink/60">{m.desc}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-4 text-xs text-ink/50">ShoeStore belum terhubung ke payment gateway. Pembayaran manual dikonfirmasi oleh admin.</p>
          </section>
        </div>

        <aside className="card h-fit p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-3xl">Ringkasan pesanan</h2>
          <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
            {items.map((it) => (
              <li key={it.id} className="flex gap-3">
                <ShoeImage src={it.image} alt="" className="h-14 w-[72px] shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{it.name}</p>
                  <p className="text-xs text-ink/50">{it.size}{it.color && ` · ${it.color}`} · ×{it.quantity}</p>
                </div>
                <p className="text-sm font-semibold">{rupiah(it.price * it.quantity)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex justify-between border-t border-ink/10 pt-4 text-base font-bold">
            <span>Total</span><span>{rupiah(total)}</span>
          </div>
          <p className="mt-1 text-xs text-ink/50">Total dihitung ulang oleh server berdasarkan harga terbaru.</p>
          <button className="btn btn-primary mt-5 w-full py-3" disabled={busy}>
            {busy && <Spinner className="h-4 w-4 text-white" />} Konfirmasi pesanan
          </button>
          <Link to="/cart" className="mt-3 block text-center text-sm text-ink/60 hover:text-ink">← Kembali ke keranjang</Link>
        </aside>
      </form>
    </div>
  )
}
