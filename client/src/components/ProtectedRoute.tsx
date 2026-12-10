import { LoaderCircle } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/auth-context'

export function FullScreenLoader() {
  return <div className="flex min-h-screen items-center justify-center bg-[#f6f9f7] text-emerald-700">
    <LoaderCircle className="animate-spin" size={30} aria-label="Loading" />
  </div>
}

/** Only logged-in users can see the children; everyone else is sent to the login page. */
export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullScreenLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <>{children}</>
}
