import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { AuthContext } from './auth-context'
import type { AuthContextValue } from './auth-context'
import { clearToken, fetchMe, getToken, loginUser, logoutUser, onUnauthorized, registerUser, setToken } from '../services/api'
import type { User } from '../types'

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  // Only "loading" when there is a saved token that still has to be verified.
  const [loading, setLoading] = useState<boolean>(() => getToken() !== null)

  useEffect(() => {
    onUnauthorized(() => setUser(null))
    return () => onUnauthorized(null)
  }, [])

  useEffect(() => {
    if (!getToken()) return
    let alive = true
    fetchMe()
      .then(result => { if (alive) setUser(result.user) })
      .catch(() => { if (alive) setUser(null) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const result = await loginUser(email, password)
    setToken(result.token)
    setUser(result.user)
  }, [])

  const register = useCallback(async (name: string, email: string, password: string) => {
    const result = await registerUser(name, email, password)
    setToken(result.token)
    setUser(result.user)
  }, [])

  const logout = useCallback(async () => {
    try { await logoutUser() } catch { /* the token is discarded locally either way */ }
    clearToken()
    setUser(null)
  }, [])

  const value = useMemo<AuthContextValue>(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
