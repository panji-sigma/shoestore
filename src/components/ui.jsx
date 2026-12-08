import { useEffect } from 'react'
import { AlertTriangle, Loader2, PackageOpen, X } from 'lucide-react'
import { cx, ORDER_STATUS, PAYMENT_STATUS } from '../utils/format'

export function Spinner({ className = 'h-5 w-5' }) {
  return <Loader2 className={cx('animate-spin text-ink/60', className)} aria-label="Memuat" />
}

export function FullPageSpinner() {
  return (
    <div className="grid min-h-screen place-items-center bg-bone-50">
      <Spinner className="h-8 w-8" />
    </div>
  )
}

export function PageLoader({ label = 'Memuat…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-24 text-sm text-ink/60">
      <Spinner /> {label}
    </div>
  )
}

export function EmptyState({ icon: Icon = PackageOpen, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-bone-200">
        <Icon className="h-6 w-6 text-ink/50" />
      </div>
      <h3 className="font-display text-2xl">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-ink/60">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-red-50">
        <AlertTriangle className="h-6 w-6 text-red-600" />
      </div>
      <h3 className="font-display text-2xl">Gagal memuat data</h3>
      <p className="mt-1 max-w-md text-sm text-ink/60">{message}</p>
      {onRetry && (
        <button className="btn btn-outline mt-5" onClick={onRetry}>
          Coba lagi
        </button>
      )}
    </div>
  )
}

export function Badge({ children, className }) {
  return <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', className)}>{children}</span>
}

export const OrderStatusBadge = ({ status }) => (
  <Badge className={ORDER_STATUS[status]?.cls}>{ORDER_STATUS[status]?.label || status}</Badge>
)
export const PaymentStatusBadge = ({ status }) => (
  <Badge className={PAYMENT_STATUS[status]?.cls}>{PAYMENT_STATUS[status]?.label || status}</Badge>
)

export function Modal({ open, onClose, title, children, size = 'md', footer }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  const width = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' }[size]
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={onClose} />
      <div className={cx('relative flex max-h-[90vh] w-full animate-rise flex-col rounded-2xl bg-white shadow-2xl', width)}>
        <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
          <h2 className="font-display text-2xl">{title}</h2>
          <button onClick={onClose} className="rounded-full p-1.5 text-ink/50 hover:bg-ink/5 hover:text-ink" aria-label="Tutup">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-ink/10 px-6 py-4">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Hapus', loading, onConfirm, onClose, danger = true }) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose} disabled={loading}>
            Batal
          </button>
          <button className={cx('btn', danger ? 'btn-danger' : 'btn-primary')} onClick={onConfirm} disabled={loading}>
            {loading && <Spinner className="h-4 w-4 text-white" />} {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-ink/70">{message}</p>
    </Modal>
  )
}

export function Field({ label, error, children, hint }) {
  return (
    <div>
      {label && <label className="label">{label}</label>}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink/50">{hint}</p>}
      {error && <p className="field-error">{error}</p>}
    </div>
  )
}

export function Skeleton({ className }) {
  return <div className={cx('animate-pulse rounded-xl bg-bone-200', className)} />
}

export function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">{label}</p>
        {Icon && <Icon className="h-5 w-5 text-brass" />}
      </div>
      <p className="mt-3 font-display text-4xl leading-none">{value}</p>
      {hint && <p className="mt-2 text-xs text-ink/50">{hint}</p>}
    </div>
  )
}
