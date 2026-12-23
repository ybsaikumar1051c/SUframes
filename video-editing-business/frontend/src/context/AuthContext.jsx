import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import adminApi from '../services/adminApi'
import { clearAdminCache } from '../admin/hooks/useAdminData'
import { TOKEN_KEY } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [admin, setAdmin] = useState(null)
  const [checking, setChecking] = useState(!!token)

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) return null
    try {
      const p = await adminApi.profile()
      setAdmin(p)
      return p
    } catch {
      localStorage.removeItem(TOKEN_KEY)
      setToken(null)
      setAdmin(null)
      return null
    } finally {
      setChecking(false)
    }
  }, [])

  useEffect(() => { if (token) refreshProfile(); else setChecking(false) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback(async (email, password) => {
    const res = await adminApi.login(email, password)
    localStorage.setItem(TOKEN_KEY, res.access_token)
    setToken(res.access_token)
    setAdmin(res.admin)
    return res
  }, [])

  const logout = useCallback(async () => {
    try { await adminApi.logout() } catch { /* ignore */ }
    clearAdminCache()
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setAdmin(null)
  }, [])

  const value = useMemo(
    () => ({ admin, token, isAuthenticated: !!token && !!admin, checking, login, logout, refreshProfile, setAdmin }),
    [admin, token, checking, login, logout, refreshProfile],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
