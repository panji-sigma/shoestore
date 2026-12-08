import { Navigate, useLocation, Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { FullPageSpinner, EmptyState } from './ui'

/**
 * Pembatas rute di sisi UI. Ini BUKAN satu-satunya pengaman:
 * akses data tetap dijaga RLS & fungsi database (lihat supabase/migrations).
 */
export default function RequireAuth({ children, admin = false }) {
  const { loading, isAuthenticated, isAdmin } = useAuth()
  const location = useLocation()

  if (loading) return <FullPageSpinner />
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  if (admin && !isAdmin) {
    return (
      <div className="grid min-h-screen place-items-center bg-bone-50">
        <EmptyState
          icon={ShieldAlert}
          title="Akses ditolak"
          description="Halaman ini hanya untuk admin ShoeStore."
          action={<Link to="/" className="btn btn-primary">Kembali ke toko</Link>}
        />
      </div>
    )
  }
  return children
}
