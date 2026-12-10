import { LoaderCircle } from 'lucide-react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAdmin } from '../context/admin-context'

/** The admin area: only a logged-in administrator gets in. Everyone else is sent to /admin/login. */
export default function AdminGuard() {
  const { admin, loading } = useAdmin()
  const location = useLocation()
  if (loading) return <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500"><LoaderCircle className="animate-spin" size={28} aria-label="Loading" /></div>
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}
