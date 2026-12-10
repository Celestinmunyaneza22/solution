import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { AdminContext } from './admin-context'
import type { AdminContextValue } from './admin-context'
import { adminLogin, adminLogout, adminMe, clearAdminToken, getAdminToken, onAdminUnauthorized, setAdminToken } from '../services/adminApi'
import type { User } from '../types'

export default function AdminProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<User | null>(null)
  const [loading, setLoading] = useState<boolean>(() => getAdminToken() !== null)

  useEffect(() => {
    onAdminUnauthorized(() => setAdmin(null))
    return () => onAdminUnauthorized(null)
  }, [])

  useEffect(() => {
    if (!getAdminToken()) return
    let alive = true
    adminMe()
      .then(user => { if (alive) setAdmin(user) })
      .catch(() => { if (alive) setAdmin(null) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const result = await adminLogin(email, password)
    setAdminToken(result.token)
    setAdmin(result.user)
  }, [])

  const logout = useCallback(async () => {
    try { await adminLogout() } catch { /* the token is discarded locally either way */ }
    clearAdminToken()
    setAdmin(null)
  }, [])

  const value = useMemo<AdminContextValue>(() => ({ admin, loading, login, logout }), [admin, loading, login, logout])
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
}
