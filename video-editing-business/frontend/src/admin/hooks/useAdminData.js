import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { getErrorMessage } from '../../services/api'

/** const { data, setData, loading, error, reload } = useAdminData(fetchFn, deps) */
export default function useAdminData(fetchFn, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const fnRef = useRef(fetchFn)
  fnRef.current = fetchFn
  const reqId = useRef(0)

  const reload = useCallback(async ({ silent = false } = {}) => {
    const id = ++reqId.current
    if (!silent) setLoading(true)
    setError(null)
    try {
      const res = await fnRef.current()
      if (id === reqId.current) setData(res)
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
