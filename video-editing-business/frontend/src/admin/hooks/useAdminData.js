import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { getErrorMessage } from '../../services/api'

/*
 * In-memory cache of the last result per call site (fetch function source + deps).
 * Revisiting an admin module shows its last data instantly and refreshes it in the
 * background, instead of a skeleton and a full network round trip on every switch.
 */
const cache = new Map()
const pageCaches = new Set()
/** Register a module-level cache so logout clears it too. */
export function trackCache(map) { pageCaches.add(map); return map }
export function clearAdminCache() { cache.clear(); pageCaches.forEach((m) => m.clear()) }

/** const { data, setData, loading, error, reload } = useAdminData(fetchFn, deps) */
export default function useAdminData(fetchFn, deps = []) {
  const key = `${fetchFn.toString()}|${JSON.stringify(deps)}`
  const keyRef = useRef(key)
  keyRef.current = key
  const [data, setDataState] = useState(() => cache.get(key) ?? null)
  const [loading, setLoading] = useState(() => !cache.has(key))
  const [error, setError] = useState(null)
  const fnRef = useRef(fetchFn)
  fnRef.current = fetchFn
  const reqId = useRef(0)

  // Local edits (optimistic updates) also update the cache so a revisit shows them.
  const setData = useCallback((next) => {
    setDataState((prev) => {
      const value = typeof next === 'function' ? next(prev) : next
      cache.set(keyRef.current, value)
      return value
    })
  }, [])

  const reload = useCallback(async ({ silent = false } = {}) => {
    const id = ++reqId.current
    const k = keyRef.current
    if (!silent && !cache.has(k)) setLoading(true)
    setError(null)
    try {
      const res = await fnRef.current()
      cache.set(k, res)
      if (id === reqId.current) setDataState(res)
      return res
    } catch (err) {
      if (id === reqId.current) {
        const msg = getErrorMessage(err)
        setError(msg)
        if (err?.response?.status !== 401) toast.error(msg)
      }
      return null
    } finally {
      if (id === reqId.current) setLoading(false)
    }
  }, [])

  useEffect(() => { reload() }, deps) // eslint-disable-line react-hooks/exhaustive-deps

  return { data, setData, loading, error, reload }
}
