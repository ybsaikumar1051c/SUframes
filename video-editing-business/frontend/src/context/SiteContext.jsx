import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import publicApi from '../services/publicApi'

const SiteContext = createContext(null)
const EMPTY = { settings: {}, services: [], pricing: [], categories: [], portfolio: [], testimonials: [] }


export function SiteProvider({ children }) {
  // Always start from fresh server data so admin changes (prices etc.) never show stale values.
  const [data, setData] = useState(EMPTY)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    try {
      const res = await publicApi.bootstrap()
      const next = { ...EMPTY, ...res, settings: res.settings || {} }
      setData(next)
      setError(null)
    } catch (e) {
      setError(e)
    } finally {
      setLoading(false)
    }
  }, [])

  // Always revalidate on mount so price changes show immediately (cache only avoids a blank first paint).
  useEffect(() => { refresh() }, [refresh])

  // Refetch when the visitor comes back to the tab, so edits made in the admin show up.
  useEffect(() => {
    let last = Date.now()
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - last > 30000) { last = Date.now(); refresh() }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh])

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
