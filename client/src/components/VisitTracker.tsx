import { useEffect } from 'react'
import { useAuth } from '../context/auth-context'
import { trackVisit } from '../services/api'

/** Counts each visitor once per browser session. The administrator's own visits are not counted. */
export default function VisitTracker() {
  const { user, loading } = useAuth()
  useEffect(() => {
    if (loading || user?.role === 'admin') return
    void trackVisit(window.location.pathname)
  }, [loading, user])
  return null
}
