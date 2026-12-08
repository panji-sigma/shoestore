import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Spinner, Field } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { EMAIL_RE } from '../utils/validators'
import { errMsg } from '../utils/format'

export default function Login() {
  useDocumentTitle('Masuk')
  const { signIn, isAuthenticated, isAdmin, loading } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from

  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  // Setelah profil termuat, arahkan sesuai role
  useEffect(() => {
    if (isAuthenticated && !loading) navigate(from || (isAdmin ? '/admin' : '/'), { replace: true })
  }, [isAuthenticated, isAdmin, loading, from, navigate])

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (!EMAIL_RE.test(form.email)) er.email = 'Format email tidak valid'
    if (!form.password) er.password = 'Password wajib diisi'
    setErrors(er)
    if (Object.keys(er).length) return

    setBusy(true)
    try {
      await signIn(form)
      toast.success('Berhasil masuk')
    } catch (err) {
      const m = errMsg(err)
      toast.error(/invalid login/i.test(m) ? 'Email atau password salah' : /confirm/i.test(m) ? 'Email belum diverifikasi. Cek kotak masuk Anda.' : m)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <p className="eyebrow">Akun</p>
      <h1 className="mt-2 font-display text-5xl">Masuk</h1>
      <p className="mt-2 text-sm text-ink/60">Belum punya akun? <Link to="/register" className="font-semibold text-ink underline">Daftar</Link></p>

      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        <Field label="Email" error={errors.email}>
          <input type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password" error={errors.password}>
          <input type="password" autoComplete="current-password" className={`input ${errors.password ? 'input-error' : ''}`} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <button className="btn btn-primary w-full py-3" disabled={busy}>
          {busy && <Spinner className="h-4 w-4 text-white" />} Masuk
        </button>
      </form>
      <Link to="/" className="mt-6 text-center text-sm text-ink/50 hover:text-ink">← Kembali ke toko</Link>
    </>
  )
}
