import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/auth-context'
import { FullScreenLoader } from './ProtectedRoute'

/** Login and register pages: logged-in users are sent to the app instead. */
export default function GuestRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullScreenLoader />
  if (user) {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from && from !== '/login' && from !== '/register' ? from : '/'} replace />
  }
  return <>{children}</>
}
