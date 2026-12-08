import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, LogOut, Menu, Package, Search, ShoppingBag, User, X } from 'lucide-react'
import Logo from './Logo'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'
import { useToast } from '../contexts/ToastContext'
import { cx, errMsg } from '../utils/format'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Products' },
  { to: '/categories', label: 'Categories' },
  { to: '/about', label: 'About' },
]

export default function Navbar() {
  const { isAuthenticated, isAdmin, profile, user, signOut } = useAuth()
  const { count } = useCart()
  const toast = useToast()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [q, setQ] = useState('')
  const menuRef = useRef(null)

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const submit = (e) => {
    e.preventDefault()
    const s = q.trim()
    navigate(s ? `/products?q=${encodeURIComponent(s)}` : '/products')
    setOpen(false)
  }

  const logout = async () => {
    try {
      await signOut()
      setMenu(false)
      navigate('/')
      toast.info('Anda telah keluar')
    } catch (e) {
      toast.error(errMsg(e))
    }
  }

  const linkCls = ({ isActive }) =>
    cx('text-sm font-semibold transition hover:text-brass-600', isActive ? 'text-ink' : 'text-ink/60')

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-bone-50/90 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-4 lg:gap-8">
        <button className="rounded-full p-2 hover:bg-ink/5 lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <Logo />
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Navigasi utama">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <form onSubmit={submit} className="ml-auto hidden max-w-xs flex-1 md:block" role="search">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari sepatu…"
              className="input rounded-full pl-10"
              aria-label="Cari produk"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Link to="/cart" className="relative rounded-full p-2.5 hover:bg-ink/5" aria-label={`Keranjang (${count} item)`}>
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brass px-1 text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenu(!menu)}
                className="flex items-center gap-2 rounded-full p-1.5 hover:bg-ink/5"
                aria-haspopup="menu"
                aria-expanded={menu}
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-xs font-bold text-white">
                  {(profile?.full_name || user?.email || '?').slice(0, 1).toUpperCase()}
                </span>
              </button>
              {menu && (
                <div className="absolute right-0 mt-2 w-60 animate-rise rounded-2xl border border-ink/10 bg-white p-2 shadow-xl" role="menu">
                  <div className="border-b border-ink/10 px-3 py-2">
                    <p className="truncate text-sm font-semibold">{profile?.full_name || 'Pelanggan'}</p>
                    <p className="truncate text-xs text-ink/50">{user?.email}</p>
                  </div>
                  <Link to="/account" onClick={() => setMenu(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-bone-100" role="menuitem">
                    <User className="h-4 w-4" /> Profil & pesanan
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" onClick={() => setMenu(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-bone-100" role="menuitem">
                      <LayoutDashboard className="h-4 w-4" /> Dashboard admin
                    </Link>
                  )}
                  <button onClick={logout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50" role="menuitem">
                    <LogOut className="h-4 w-4" /> Keluar
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm ml-1">
              Masuk
            </Link>
          )}
        </div>
      </div>

      {open && (
        <div className="animate-rise border-t border-ink/10 bg-bone-50 lg:hidden">
          <div className="container-page space-y-4 py-4">
            <form onSubmit={submit} role="search">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari sepatu…" className="input rounded-full pl-10" aria-label="Cari produk" />
              </div>
            </form>
            <nav className="grid gap-1" aria-label="Navigasi mobile">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} onClick={() => setOpen(false)} className={({ isActive }) => cx('rounded-xl px-3 py-2.5 text-sm font-semibold', isActive ? 'bg-ink text-white' : 'hover:bg-ink/5')}>
                  {l.label}
                </NavLink>
              ))}
              {isAuthenticated && (
                <NavLink to="/account" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-ink/5">
                  <Package className="h-4 w-4" /> Pesanan saya
                </NavLink>
              )}
            </nav>
          </div>
        </div>
      )}
    </header>
  )
}
