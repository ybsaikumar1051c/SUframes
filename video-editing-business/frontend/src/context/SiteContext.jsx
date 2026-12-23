import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import publicApi from '../services/publicApi'

const SiteContext = createContext(null)
const CACHE_KEY = 'vea_bootstrap_cache'
const EMPTY = { settings: {}, services: [], pricing: [], categories: [], portfolio: [], testimonials: [] }

function readCache() {
  try { return JSON.parse(sessionStorage.getItem(CACHE_KEY)) || null } catch { return null }
}

export function SiteProvider({ children }) {
  const cached = readCache()
  const [data, setData] = useState(cached || EMPTY)
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    try {
      const res = await publicApi.bootstrap()
      const next = { ...EMPTY, ...res, settings: res.settings || {} }
      setData(next)
      setError(null)
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(next)) } catch { /* quota */ }
    } catch (e) {
      setError(e)
    } finally {
      setLoading(false)
    }
  }, [])

  // Always revalidate on mount so price changes show immediately (cache only avoids a blank first paint).
  useEffect(() => { refresh() }, [refresh])

  useEffect(() => {
    const s = data.settings || {}
    if (s.favicon_url) {
      let link = document.querySelector("link[rel='icon']")
      if (link) link.href = s.favicon_url
    }
  }, [data.settings])

  const value = useMemo(() => ({ ...data, loading, error, refresh }), [data, loading, error, refresh])
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>
}

export function useSite() {
  const ctx = useContext(SiteContext)
  if (!ctx) throw new Error('useSite must be used within SiteProvider')
  return ctx
}
