import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { Field, Spinner } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { validateRegister } from '../utils/validators'
import { errMsg } from '../utils/format'

export default function Register() {
  useDocumentTitle('Daftar')
  const { signUp, isAuthenticated, loading } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [confirmSent, setConfirmSent] = useState(false)

  useEffect(() => {
    if (isAuthenticated && !loading) navigate('/', { replace: true })
  }, [isAuthenticated, loading, navigate])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const er = validateRegister(form)
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    try {
      const { needsConfirmation } = await signUp(form)
      if (needsConfirmation) setConfirmSent(true)
      else toast.success('Akun berhasil dibuat')
    } catch (err) {
      const m = errMsg(err)
      toast.error(/already registered/i.test(m) ? 'Email sudah terdaftar. Silakan masuk.' : m)
    } finally {
      setBusy(false)
    }
  }

  if (confirmSent) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-brass-100"><MailCheck className="h-6 w-6 text-brass-600" /></div>
        <h1 className="font-display text-4xl">Cek email Anda</h1>
        <p className="mt-2 text-sm text-ink/60">Kami mengirim tautan verifikasi ke <strong>{form.email}</strong>. Klik tautan tersebut lalu masuk.</p>
        <Link to="/login" className="btn btn-primary mt-6">Ke halaman masuk</Link>
      </div>
    )
  }

  return (
    <>
      <p className="eyebrow">Akun baru</p>
      <h1 className="mt-2 font-display text-5xl">Daftar</h1>
      <p className="mt-2 text-sm text-ink/60">Sudah punya akun? <Link to="/login" className="font-semibold text-ink underline">Masuk</Link></p>

      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        <Field label="Nama lengkap" error={errors.fullName}>
          <input autoComplete="name" className={`input ${errors.fullName ? 'input-error' : ''}`} value={form.fullName} onChange={set('fullName')} />
        </Field>
        <Field label="Email" error={errors.email}>
          <input type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`} value={form.email} onChange={set('email')} />
        </Field>
        <Field label="Nomor telepon (opsional)" error={errors.phone}>
          <input type="tel" autoComplete="tel" placeholder="081234567890" className={`input ${errors.phone ? 'input-error' : ''}`} value={form.phone} onChange={set('phone')} />
        </Field>
        <Field label="Password" error={errors.password} hint="Minimal 8 karakter">
          <input type="password" autoComplete="new-password" className={`input ${errors.password ? 'input-error' : ''}`} value={form.password} onChange={set('password')} />
        </Field>
        <button className="btn btn-primary w-full py-3" disabled={busy}>
          {busy && <Spinner className="h-4 w-4 text-white" />} Buat akun
        </button>
      </form>
    </>
  )
}
