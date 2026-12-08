import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BarChart3, FolderTree, LayoutDashboard, LogOut, Menu, Package, ShoppingCart, Store, Users, X,
} from 'lucide-react'
import Logo from '../components/Logo'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { cx, errMsg } from '../utils/format'

const nav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Produk', icon: Package },
  { to: '/admin/categories', label: 'Kategori', icon: FolderTree },
  { to: '/admin/orders', label: 'Pesanan', icon: ShoppingCart },
  { to: '/admin/customers', label: 'Pelanggan', icon: Users },
  { to: '/admin/reports', label: 'Laporan', icon: BarChart3 },
]

export default function AdminLayout() {
  const { profile, user, signOut } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const logout = async () => {
    try {
      await signOut()
      navigate('/login')
    } catch (e) {
      toast.error(errMsg(e))
    }
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo to="/admin" light />
        <button className="rounded-full p-1.5 hover:bg-white/10 lg:hidden" onClick={() => setOpen(false)} aria-label="Tutup menu">
          <X className="h-5 w-5" />
        </button>
      </div>
      <p className="eyebrow px-5 pb-2 pt-4">Admin</p>
      <nav className="flex-1 space-y-1 px-3" aria-label="Navigasi admin">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              cx(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
                isActive ? 'bg-white text-ink' : 'text-white/70 hover:bg-white/10 hover:text-white',
              )
            }
          >
            <Icon className="h-[18px] w-[18px]" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-white/10 p-3">
        <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/10 hover:text-white">
          <Store className="h-[18px] w-[18px]" /> Lihat toko
        </Link>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-bone-100 lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-64 animate-rise">{sidebar}</aside>
        </div>
      )}

      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-ink/10 bg-bone-50/90 px-4 backdrop-blur sm:px-8">
        <button className="rounded-full p-2 hover:bg-ink/5 lg:hidden" onClick={() => setOpen(true)} aria-label="Buka menu">
          <Menu className="h-5 w-5" />
        </button>
        <p className="font-display text-2xl">Panel Admin</p>
        <div className="ml-auto flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold leading-tight">{profile?.full_name || 'Admin'}</p>
            <p className="text-xs text-ink/50">{user?.email}</p>
          </div>
          <button onClick={logout} className="btn btn-outline btn-sm">
            <LogOut className="h-4 w-4" /> Keluar
          </button>
        </div>
      </header>

      <main className="p-4 sm:p-8">
        <Outlet />
      </main>
    </div>
  )
}
